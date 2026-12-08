var currentMission = "mission1";
var terminalOutput = document.getElementById("terminal-output");
var cliInput = document.getElementById("cli-input");
var promptEl = document.getElementById("prompt");
var modeBadge = document.getElementById("mode-badge");
var cablingStatus = document.getElementById("cabling-status");
var cableSvg = document.getElementById("cable-svg");
var portPicker = document.getElementById("port-picker");
var portPickerTitle = document.getElementById("port-picker-title");
var portPickerList = document.getElementById("port-picker-list");

function createRouterState() {
  var ifaces = {};
  ifaces["GigabitEthernet0/0"] = { short: "Gi0/0", ip: "unassigned", mask: "", adminUp: false, isSub: false, dot1q: null };
  ifaces["GigabitEthernet0/1"] = { short: "Gi0/1", ip: "unassigned", mask: "", adminUp: false, isSub: false, dot1q: null };
  ifaces["GigabitEthernet0/2"] = { short: "Gi0/2", ip: "unassigned", mask: "", adminUp: false, isSub: false, dot1q: null };

  return {
    id: "R1",
    type: "router",
    hostname: "Router",
    mode: "user",
    currentIface: null,
    ifaceRange: new Array(),
    currentVlan: null,
    interfaces: ifaces,
    vlans: {},
    ospf: { processId: null, routerId: "", networks: new Array(), passiveIfaces: new Array() },
    dhcp: { excluded: new Array(), pools: {}, bindings: new Array(), currentPool: null },
    acls: {},
    nat: { insideIfaces: new Array(), outsideIfaces: new Array(), rules: new Array(), translations: new Array() },
    history: new Array(),
    historyIndex: -1,
    lines: new Array(
      { text: "RouterOS CLI Emulator, Version 15.1", cls: "" },
      { text: "Type '?' for available commands.\n", cls: "sys-msg" }
    )
  };
}

function createSwitchState() {
  var ifaces = {};
  var i;
  for (i = 1; i <= 24; i++) {
    var name = "FastEthernet0/" + i;
    ifaces[name] = {
      short: "Fa0/" + i,
      num: i,
      prefix: "FastEthernet0/",
      mode: "dynamic auto",
      accessVlan: 1,
      nativeVlan: 1,
      allowedVlans: "1-4094",
      adminUp: true
    };
  }
  for (i = 1; i <= 2; i++) {
    var gname = "GigabitEthernet0/" + i;
    ifaces[gname] = {
      short: "Gi0/" + i,
      num: i,
      prefix: "GigabitEthernet0/",
      mode: "dynamic auto",
      accessVlan: 1,
      nativeVlan: 1,
      allowedVlans: "1-4094",
      adminUp: true
    };
  }

  var vlans = {};
  vlans["1"] = { id: 1, name: "default", status: "active", protected: true };
  vlans["1002"] = { id: 1002, name: "fddi-default", status: "act/unsup", protected: true };
  vlans["1003"] = { id: 1003, name: "token-ring-default", status: "act/unsup", protected: true };
  vlans["1004"] = { id: 1004, name: "fddinet-default", status: "act/unsup", protected: true };
  vlans["1005"] = { id: 1005, name: "trnet-default", status: "act/unsup", protected: true };

  return {
    id: "SW1",
    type: "switch",
    hostname: "Switch",
    mode: "user",
    currentIface: null,
    ifaceRange: new Array(),
    currentVlan: null,
    interfaces: ifaces,
    vlans: vlans,
    history: new Array(),
    historyIndex: -1,
    lines: new Array(
      { text: "SwitchOS CLI Emulator, Version 15.0", cls: "" },
      { text: "Type '?' for available commands.\n", cls: "sys-msg" }
    )
  };
}

function createPCState(id, label) {
  var ifaces = {};
  ifaces["FastEthernet0"] = { short: "Fa0", ip: "0.0.0.0", mask: "0.0.0.0", gateway: "0.0.0.0", adminUp: true };

  return {
    id: id,
    type: "pc",
    hostname: label,
    mode: "pc",
    interfaces: ifaces,
    history: new Array(),
    historyIndex: -1,
    lines: new Array(
      { text: label + " Virtual PC Command Line 1.0", cls: "" },
      { text: "Type 'help' or 'ipconfig' to view/set IP settings.\n", cls: "sys-msg" }
    )
  };
}

var devices = {
  R1: createRouterState(),
  SW1: createSwitchState(),
  PC1: createPCState("PC1", "PC1"),
  PC2: createPCState("PC2", "PC2")
};

var activeDeviceId = "R1";
var currentTool = "select";
var pendingCable = null;
var links = new Array();

function getDevice() {
  return devices[activeDeviceId];
}

/* ================= TOPOLOGY & CABLING ================= */

function setTool(tool) {
  currentTool = tool;
  pendingCable = null;
  closePortPicker();

  var ids = new Array("tool-select", "tool-straight", "tool-crossover", "tool-delete");
  var i;
  for (i = 0; i < ids.length; i++) {
    var btnId = ids.at(i);
    var el = document.getElementById(btnId);
    if (btnId === "tool-" + tool) {
      el.className = tool === "delete" ? "tool-btn danger active" : "tool-btn active";
    } else {
      el.className = tool === "delete" ? "tool-btn danger" : "tool-btn";
    }
  }

  updateNodeHighlights();

  if (tool === "select") {
    cablingStatus.textContent = "Click a device to open its CLI";
  } else if (tool === "straight") {
    cablingStatus.textContent = "Straight-Through: Click first device";
  } else if (tool === "crossover") {
    cablingStatus.textContent = "Crossover: Click first device";
  } else if (tool === "delete") {
    cablingStatus.textContent = "Delete mode: Click a device to remove its cables";
  }
}

function updateNodeHighlights() {
  var devIds = new Array("R1", "SW1", "PC1", "PC2");
  var i;
  for (i = 0; i < devIds.length; i++) {
    var id = devIds.at(i);
    var node = document.getElementById("node-" + id);
    var baseCls = "device-node " + devices[id].type + "-node";
    if (pendingCable && pendingCable.devA === id) {
      baseCls += " cable-source";
    } else if (id === activeDeviceId) {
      baseCls += " selected-node";
    }
    node.className = baseCls;
  }
}

function isPortUsed(devId, portName) {
  var i;
  for (i = 0; i < links.length; i++) {
    var lk = links.at(i);
    if (lk.devA === devId && lk.portA === portName) return true;
    if (lk.devB === devId && lk.portB === portName) return true;
  }
  return false;
}

function openPortPicker(devId, onSelect) {
  var dev = devices[devId];
  portPickerTitle.textContent = devId + " — Choose Port";
  portPickerList.innerHTML = "";

  var keys = Object.keys(dev.interfaces);
  var i;
  for (i = 0; i < keys.length; i++) {
    var k = keys.at(i);
    var itf = dev.interfaces[k];
    if (itf.isSub) continue;

    var btn = document.createElement("button");
    btn.className = "picker-item";
    var used = isPortUsed(devId, k);
    btn.textContent = itf.short + (used ? " (Connected)" : "");
    btn.disabled = used;
    btn.onclick = (function(chosenPort) {
      return function() {
        closePortPicker();
        onSelect(chosenPort);
      };
    })(k);
    portPickerList.appendChild(btn);
  }

  portPicker.className = "port-picker";
}

function closePortPicker() {
  portPicker.className = "port-picker hidden";
}

function evaluateCableType(typeA, typeB, cableType) {
  var unlikePair =
    (typeA === "pc" && typeB === "switch") ||
    (typeA === "switch" && typeB === "pc") ||
    (typeA === "switch" && typeB === "router") ||
    (typeA === "router" && typeB === "switch");

  if (cableType === "straight") {
    return unlikePair;
  }
  if (cableType === "crossover") {
    return !unlikePair;
  }
  return false;
}

function isLinkUp(lk) {
  if (!lk.validCable) return false;
  var itfA = devices[lk.devA].interfaces[lk.portA];
  var itfB = devices[lk.devB].interfaces[lk.portB];
  return Boolean(itfA && itfB && itfA.adminUp && itfB.adminUp);
}

function isInterfacePhysicallyUp(devId, ifaceName) {
  var dev = devices[devId];
  var itf = dev.interfaces[ifaceName];
  if (!itf) return false;
  var checkPort = itf.isSub ? itf.parent : ifaceName;
  var i;
  for (i = 0; i < links.length; i++) {
    var lk = links.at(i);
    if ((lk.devA === devId && lk.portA === checkPort) || (lk.devB === devId && lk.portB === checkPort)) {
      return isLinkUp(lk);
    }
  }
  return false;
}

function handleNodeClick(devId) {
  if (currentTool === "select") {
    switchDevice(devId);
    return;
  }

  if (currentTool === "delete") {
    var kept = new Array();
    var removedCount = 0;
    var i;
    for (i = 0; i < links.length; i++) {
      var lk = links.at(i);
      if (lk.devA === devId || lk.devB === devId) {
        removedCount++;
      } else {
        kept.push(lk);
      }
    }
    links = kept;
    renderCables();
    cablingStatus.textContent = removedCount > 0 ? "Removed " + removedCount + " cable(s) from " + devId : "No cables attached to " + devId;
    return;
  }

  if (currentTool === "straight" || currentTool === "crossover") {
    if (!pendingCable) {
      openPortPicker(devId, function(portA) {
        pendingCable = { devA: devId, portA: portA, cableType: currentTool };
        updateNodeHighlights();
        cablingStatus.textContent = devId + " (" + devices[devId].interfaces[portA].short + ") selected -> Click destination device";
      });
    } else {
      if (pendingCable.devA === devId) {
        cablingStatus.textContent = "Cannot connect a device to itself. Pick another device.";
        return;
      }
      openPortPicker(devId, function(portB) {
        var devA = pendingCable.devA;
        var portA = pendingCable.portA;
        var cType = pendingCable.cableType;
        var valid = evaluateCableType(devices[devA].type, devices[devId].type, cType);

        links.push({
          devA: devA,
          portA: portA,
          devB: devId,
          portB: portB,
          cableType: cType,
          validCable: valid
        });

        pendingCable = null;
        setTool("select");
        renderCables();

        if (valid) {
          cablingStatus.textContent = "Connected " + devA + " <-> " + devId + " (" + cType + " OK)";
        } else {
          cablingStatus.textContent = "WARNING: Wrong cable type (" + cType + ") between " + devA + " and " + devId + " — Link DOWN!";
        }
      });
    }
  }
}

function autoWireLab() {
  links = new Array();
  links.push({ devA: "PC1", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
/* ================= TERMINAL & IOS CLI ENGINE ================= */

function switchDevice(devId) {
  if (!devices[devId]) return;
  activeDeviceId = devId;

  var allIds = new Array("R1", "SW1", "PC1", "PC2");
  var i;
  for (i = 0; i < allIds.length; i++) {
    var id = allIds.at(i);
    document.getElementById("btn-" + id).className = id === devId ? "device-btn active" : "device-btn";
  }

  updateNodeHighlights();
  renderTerminal();
  updatePrompt();
  cliInput.focus();
}

function renderTerminal() {
  var dev = getDevice();
  terminalOutput.innerHTML = "";
  var i;
  for (i = 0; i < dev.lines.length; i++) {
    var entry = dev.lines.at(i);
    var div = document.createElement("div");
    if (entry.cls) div.className = entry.cls;
    div.textContent = entry.text;
    terminalOutput.appendChild(div);
  }
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

function isValidIp(ip) {
  if (!ip) return false;
  var octets = ip.split(".");
  if (octets.length !== 4) return false;
  var i;
  for (i = 0; i < 4; i++) {
    var part = octets.at(i);
    if (part.length === 0) return false;
    var num = parseInt(part, 10);
    if (isNaN(num) || num < 0 || num > 255 || String(num) !== part) return false;
  }
  return true;
}

function isValidMask(mask) {
  return isValidIp(mask);
}

function intToIp(num) {
  var b1 = (num >>> 24) & 255;
  var b2 = (num >>> 16) & 255;
  var b3 = (num >>> 8) & 255;
  var b4 = num & 255;
  return b1 + "." + b2 + "." + b3 + "." + b4;
}

function sameSubnet(ipA, ipB, mask) {
  return isSameSubnet(ipA, mask, ipB);
}

function printLine(text, cls) {
  var dev = getDevice();
  dev.lines.push({ text: text, cls: cls || "" });
  var div = document.createElement("div");
  if (cls) div.className = cls;
  div.textContent = text;
  terminalOutput.appendChild(div);
  terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

function getPromptString(dev) {
  if (dev.type === "pc") return dev.hostname + ">";
  if (dev.mode === "user") return dev.hostname + ">";
  if (dev.mode === "priv") return dev.hostname + "#";
  if (dev.mode === "config") return dev.hostname + "(config)#";
  if (dev.mode === "config-if") return dev.hostname + "(config-if)#";
  if (dev.mode === "config-subif") return dev.hostname + "(config-subif)#";
  if (dev.mode === "config-if-range") return dev.hostname + "(config-if-range)#";
  if (dev.mode === "config-vlan") return dev.hostname + "(config-vlan)#";
  if (dev.mode === "config-router") return dev.hostname + "(config-router)#";
  if (dev.mode === "dhcp-config") return dev.hostname + "(dhcp-config)#";
  return dev.hostname + ">";
}

function updatePrompt() {
  var dev = getDevice();
  promptEl.textContent = getPromptString(dev);

  var label = "User EXEC";
  if (dev.type === "pc") label = "PC Command Prompt";
  else if (dev.mode === "priv") label = "Privileged EXEC";
  else if (dev.mode === "config") label = "Global Config";
  else if (dev.mode === "config-if") label = "Interface Config";
  else if (dev.mode === "config-subif") label = "Subinterface Config";
  else if (dev.mode === "config-if-range") label = "Interface Range Config";
  else if (dev.mode === "config-vlan") label = "VLAN Config";
  else if (dev.mode === "config-router") label = "Router OSPF Config";
  else if (dev.mode === "dhcp-config") label = "DHCP Pool Config";
  modeBadge.textContent = label;
}

function normalizeInterface(dev, raw) {
  if (!raw) return null;
  var s = raw.toLowerCase().replace(/\s+/g, "");

  if (dev.type === "router") {
    var base = null;
    var subPart = "";
    var dotIdx = s.indexOf(".");
    var mainPart = dotIdx === -1 ? s : s.substring(0, dotIdx);
    if (dotIdx !== -1) {
      subPart = s.substring(dotIdx + 1);
    }

    if (mainPart === "g0/0" || mainPart === "gi0/0" || mainPart === "gigabitethernet0/0") base = "GigabitEthernet0/0";
    if (mainPart === "g0/1" || mainPart === "gi0/1" || mainPart === "gigabitethernet0/1") base = "GigabitEthernet0/1";
    if (mainPart === "g0/2" || mainPart === "gi0/2" || mainPart === "gigabitethernet0/2") base = "GigabitEthernet0/2";
    if (!base) return null;

    if (dotIdx === -1) return base;

    var subId = parseInt(subPart, 10);
    if (isNaN(subId) || subId < 1 || subId > 4094 || String(subId) !== subPart) return null;

    var fullSub = base + "." + subId;
    if (!dev.interfaces[fullSub]) {
      var parentShort = dev.interfaces[base].short;
      dev.interfaces[fullSub] = {
        short: parentShort + "." + subId,
        parent: base,
        ip: "unassigned",
        mask: "",
        adminUp: dev.interfaces[base].adminUp,
        isSub: true,
        dot1q: null
      };
    }
    return fullSub;
  }

  if (dev.type === "switch") {
    var numStr = "";
    var prefix = "";
    if (s.indexOf("fastethernet0/") === 0) {
      prefix = "FastEthernet0/";
      numStr = s.substring(14);
    } else if (s.indexOf("fa0/") === 0) {
      prefix = "FastEthernet0/";
      numStr = s.substring(4);
    } else if (s.indexOf("f0/") === 0) {
      prefix = "FastEthernet0/";
      numStr = s.substring(3);
    } else if (s.indexOf("gigabitethernet0/") === 0) {
      prefix = "GigabitEthernet0/";
      numStr = s.substring(17);
    } else if (s.indexOf("gi0/") === 0) {
      prefix = "GigabitEthernet0/";
      numStr = s.substring(4);
    } else if (s.indexOf("g0/") === 0) {
      prefix = "GigabitEthernet0/";
      numStr = s.substring(3);
    }

    var full = prefix + numStr;
    if (dev.interfaces[full]) return full;
    return null;
  }
  return null;
}

function parseInterfaceRange(dev, rangeText) {
  if (dev.type !== "switch") return null;
  var clean = rangeText.toLowerCase().replace(/\s+/g, "");
  var dashIdx = clean.indexOf("-");
  if (dashIdx === -1) return null;

  var leftPart = clean.substring(0, dashIdx);
  var endNumStr = clean.substring(dashIdx + 1);
  var endNum = parseInt(endNumStr, 10);
  if (isNaN(endNum)) return null;

  var startIface = normalizeInterface(dev, leftPart);
  if (!startIface) return null;

  var info = dev.interfaces[startIface];
  var startNum = info.num;
  if (endNum < startNum) return null;

  var list = new Array();
  var i;
  for (i = startNum; i <= endNum; i++) {
    var candidate = info.prefix + i;
    if (!dev.interfaces[candidate]) return null;
    list.push(candidate);
  }
  return list;
}

function padRight(str, len) {
  var s = String(str);
  while (s.length < len) s += " ";
  return s;
}

function padVlanId(id) {
  var s = String(id);
  while (s.length < 4) s = "0" + s;
  return s;
}

function ipToInt(ip) {
  var parts = ip.split(".");
  if (parts.length !== 4) return null;
  var n = 0;
  var i;
  for (i = 0; i < 4; i++) {
    var octet = parseInt(parts.at(i), 10);
    if (isNaN(octet) || octet < 0 || octet > 255 || String(octet) !== parts.at(i)) return null;
    n = (n * 256) + octet;
  }
  return n;
}

function isSameSubnet(ipA, maskA, ipB) {
  var a = ipToInt(ipA);
  var m = ipToInt(maskA);
  var b = ipToInt(ipB);
  if (a === null || m === null || b === null) return false;
  return Math.floor(a / (4294967296 - m)) === Math.floor(b / (4294967296 - m));
}

function getLinkForPort(devId, portName) {
  var i;
  for (i = 0; i < links.length; i++) {
    var lk = links.at(i);
    if (lk.devA === devId && lk.portA === portName) {
      return { link: lk, peerDev: lk.devB, peerPort: lk.portB };
    }
    if (lk.devB === devId && lk.portB === portName) {
      return { link: lk, peerDev: lk.devA, peerPort: lk.portA };
    }
  }
  return null;
}

function findRouterInterfaceForVlan(vlanId) {
  var r1 = devices["R1"];
  var sw1 = devices["SW1"];
  var rKeys = Object.keys(r1.interfaces);
  var i;
  for (i = 0; i < rKeys.length; i++) {
    var rk = rKeys.at(i);
    var rItf = r1.interfaces[rk];
    if (!rItf.adminUp || rItf.ip === "unassigned" || !isInterfacePhysicallyUp("R1", rk)) continue;
    var parentPort = rItf.isSub ? rItf.parent : rk;
    var rHop = getLinkForPort("R1", parentPort);
    if (!rHop || !isLinkUp(rHop.link) || rHop.peerDev !== "SW1") continue;
    var swPort = sw1.interfaces[rHop.peerPort];
    if (rItf.isSub && swPort.mode === "trunk" && rItf.dot1q === vlanId) return rItf;
    if (!rItf.isSub && swPort.mode !== "trunk" && swPort.accessVlan === vlanId) return rItf;
  }
  return null;
}

function canRouterReachTarget(dev, targetIp) {
  if (dev.type !== "router") return false;
  var rKeys = Object.keys(dev.interfaces);
  var i;
  for (i = 0; i < rKeys.length; i++) {
    var rk = rKeys.at(i);
    var rItf = dev.interfaces[rk];
    if (rItf.adminUp && rItf.ip === targetIp && isInterfacePhysicallyUp(dev.id, rk)) {
      return true;
    }
  }
  var pcIds = new Array("PC1", "PC2");
  var p;
  for (p = 0; p < pcIds.length; p++) {
    var pcId = pcIds.at(p);
    var pc = devices[pcId];
    var nic = pc.interfaces["FastEthernet0"];
    if (nic.ip === targetIp && nic.gateway !== "0.0.0.0") {
      if (canReachTarget(pcId, nic.gateway)) {
        return true;
      }
    }
  }
  return false;
}

function ipMatchesWildcard(ipStr, ruleIp, wildcardStr) {
  if (ruleIp === "any") return true;
  var ipParts = ipStr.split(".");
  var rParts = ruleIp.split(".");
  var wParts = (wildcardStr || "0.0.0.0").split(".");
  if (ipParts.length !== 4 || rParts.length !== 4 || wParts.length !== 4) return false;
  var idx;
  for (idx = 0; idx < 4; idx++) {
    var ipOct = parseInt(ipParts.at(idx), 10);
    var rOct = parseInt(rParts.at(idx), 10);
    var wOct = parseInt(wParts.at(idx), 10);
    if ((ipOct & (~wOct & 255)) !== (rOct & (~wOct & 255))) {
      return false;
    }
  }
  return true;
}

function evaluateRouterAcl(routerDev, aclNum, srcIp, dstIp, proto, countHit) {
  if (!aclNum || !routerDev || !routerDev.acls || !routerDev.acls[aclNum]) {
    return true;
  }
  var rules = routerDev.acls[aclNum];
  if (rules.length === 0) return true;
  var ri;
  for (ri = 0; ri < rules.length; ri++) {
    var rule = rules.at(ri);
    var protoOk = (rule.proto === "ip" || rule.proto === proto);
function executeShowCommand(dev, lower) {
  if (dev.type === "router" && (lower === "sh ip dhcp binding" || lower === "show ip dhcp binding")) {
    printLine("Bindings from all pools not associated with VRF:");
    printLine("IP address          Client-ID/              Lease expiration        Type");
    printLine("                    Hardware address");
    if (!dev.dhcp || dev.dhcp.bindings.length === 0) {
      printLine("(no active bindings)");
    } else {
      var bi;
      for (bi = 0; bi < dev.dhcp.bindings.length; bi++) {
        var b = dev.dhcp.bindings.at(bi);
        printLine(b.ip + "        " + b.mac + "          Infinite                Automatic");
      }
    }
    return true;
  }
  if (dev.type === "router" && (lower === "sh ip dhcp pool" || lower === "show ip dhcp pool")) {
    var pKeys = dev.dhcp ? Object.keys(dev.dhcp.pools) : new Array();
    if (pKeys.length === 0) {
      printLine("No DHCP pools configured.");
      return true;
    }
    var pi;
    for (pi = 0; pi < pKeys.length; pi++) {
      var pName = pKeys.at(pi);
      var pObj = dev.dhcp.pools[pName];
      printLine("Pool " + pName + " :");
      printLine("   Network: " + (pObj.network || "unassigned") + " / " + (pObj.mask || "unassigned"));
      printLine("   Default-router: " + (pObj.defaultRouter || "none"));
      if (pObj.dnsServer) printLine("   DNS-server: " + pObj.dnsServer);
    }
    return true;
  }

  if (dev.type === "router" && (lower === "sh ip ospf" || lower === "show ip ospf" || lower === "show ip protocols" || lower === "sh ip protocols")) {
    if (!dev.ospf || !dev.ospf.processId) {
      printLine("%OSPF: Routing process not configured", "err-msg");
      return true;
    }
    var ridDisplay = dev.ospf.routerId || "auto-selected";
    printLine("Routing Process \"ospf " + dev.ospf.processId + "\" with ID " + ridDisplay);
    printLine("  Routing for Networks:");
    if (dev.ospf.networks.length === 0) {
      printLine("    (none)");
    } else {
      var ni;
      for (ni = 0; ni < dev.ospf.networks.length; ni++) {
        var netObj = dev.ospf.networks.at(ni);
        printLine("    " + netObj.net + " " + netObj.wildcard + " area " + netObj.area);
      }
    }
    printLine("  Passive Interface(s): " + (dev.ospf.passiveIfaces.length > 0 ? dev.ospf.passiveIfaces.join(", ") : "None"));
    return true;
  }

  if (lower === "sh ip int br" || lower === "show ip interface brief" || lower === "show ip int br") {
    printLine("Interface              IP-Address      OK? Method Status                Protocol");
    var keys = Object.keys(dev.interfaces);
    var i;
    for (i = 0; i < keys.length; i++) {
      var k = keys.at(i);
      var itf = dev.interfaces[k];
      var ipStr = dev.type === "router" ? itf.ip : "unassigned";
      var physUp = isInterfacePhysicallyUp(activeDeviceId, k);
      var status = !itf.adminUp ? "administratively down" : "up";
      var proto = (itf.adminUp && physUp) ? "up" : "down";
      printLine(
        padRight(k, 23) +
        padRight(ipStr, 16) +
        padRight("YES", 4) +
        padRight("manual", 7) +
        padRight(status, 22) +
        proto
      );
    }
    return true;
  }
  if (dev.type === "router" && (lower === "sh ip route" || lower === "show ip route")) {
    printLine("Codes: C - connected, L - local, S - static");
    printLine("");
    var rKeys = Object.keys(dev.interfaces);
    var rIdx;
    var hasRoutes = false;
    for (rIdx = 0; rIdx < rKeys.length; rIdx++) {
      var rk = rKeys.at(rIdx);
      var rItf = dev.interfaces[rk];
      if (rItf.adminUp && rItf.ip !== "unassigned" && isInterfacePhysicallyUp(activeDeviceId, rk)) {
        hasRoutes = true;
        printLine("C    " + rItf.ip + " (" + rItf.mask + ") is directly connected, " + rk);
        printLine("L    " + rItf.ip + "/32 is directly connected, " + rk);
      }
    }
    if (!hasRoutes) {
      printLine("Gateway of last resort is not set");
    }
    printLine("");
    return true;
  }
  if (dev.type === "switch" && (lower === "sh vlan br" || lower === "show vlan brief")) {
    printLine("");
    printLine("VLAN Name                             Status    Ports");
    printLine("---- -------------------------------- --------- -------------------------------");
    var vKeys = Object.keys(dev.vlans);
    var vi;
    for (vi = 0; vi < vKeys.length; vi++) {
      var vId = vKeys.at(vi);
      var vName = dev.vlans[vId].name;
      var portsList = new Array();
      var pKeys = Object.keys(dev.interfaces);
      var pi;
      for (pi = 0; pi < pKeys.length; pi++) {
        var pk = pKeys.at(pi);
        var pItf = dev.interfaces[pk];
        if (pItf.mode === "access" && String(pItf.accessVlan) === String(vId)) {
          portsList.push(pItf.short);
        }
      }
      printLine(
        padRight(String(vId), 5) +
        padRight(vName, 33) +
        padRight("active", 10) +
        portsList.join(", ")
      );
    }
    printLine("");
    return true;
  }
  if (dev.type === "switch" && (lower === "sh int trunk" || lower === "show interfaces trunk")) {
    printLine("");
    printLine("Port        Mode             Encapsulation  Status        Native vlan");
    var keys = Object.keys(dev.interfaces);
    var i;
    for (i = 0; i < keys.length; i++) {
      var k = keys.at(i);
      var itf = dev.interfaces[k];
      if (itf.mode === "trunk") {
        printLine(
          padRight(itf.short, 12) +
          padRight("on", 17) +
          padRight("802.1q", 15) +
          padRight("trunking", 14) +
          itf.nativeVlan
        );
      }
    }
    printLine("\nPort        Vlans allowed on trunk");
    for (i = 0; i < keys.length; i++) {
      var k2 = keys.at(i);
      var itf2 = dev.interfaces[k2];
      if (itf2.mode === "trunk") {
        printLine(padRight(itf2.short, 12) + itf2.allowedVlans);
      }
    }
    printLine("");
    return true;
  }

  if (dev.type === "switch" && (lower === "sh int status" || lower === "show interfaces status")) {
    printLine("Port      Name               Status       Vlan       Duplex  Speed Type");
    var keys = Object.keys(dev.interfaces);
    var i;
    for (i = 0; i < keys.length; i++) {
      var k = keys.at(i);
      var itf = dev.interfaces[k];
      var physUp = isInterfacePhysicallyUp(activeDeviceId, k);
      var st = !itf.adminUp ? "disabled" : (physUp ? "connected" : "notconnect");
      var vl = itf.mode === "trunk" ? "trunk" : String(itf.accessVlan);
      printLine(
        padRight(itf.short, 10) +
        padRight("", 19) +
        padRight(st, 13) +
        padRight(vl, 11) +
        padRight("a-full", 8) +
        "a-100 10/100BaseTX"
      );
    }
    return true;
  }
  if (dev.type === "router" && (lower === "sh access-lists" || lower === "show access-lists" || lower === "show ip access-lists" || lower === "sh ip access-lists")) {
    var aKeys = dev.acls ? Object.keys(dev.acls) : new Array();
    if (aKeys.length === 0) {
      printLine("No access lists configured.");
      return true;
    }
    var ai;
    for (ai = 0; ai < aKeys.length; ai++) {
      var aNum = aKeys.at(ai);
      var rules = dev.acls[aNum];
      var headerType = parseInt(aNum, 10) >= 100 ? "Extended IP access list " : "Standard IP access list ";
      printLine(headerType + aNum);
      var ri;
      for (ri = 0; ri < rules.length; ri++) {
        var r = rules.at(ri);
        var seq = (ri + 1) * 10;
        var matchTxt = r.matches > 0 ? " (" + r.matches + " matches)" : "";
        if (r.type === "standard") {
          var sDesc = r.src === "any" ? "any" : (r.srcWc === "0.0.0.0" ? r.src : r.src + ", wildcard bits " + r.srcWc);
          printLine("    " + seq + " " + r.action + " " + sDesc + matchTxt);
        } else {
          var eSrcDesc = r.src === "any" ? "any" : (r.srcWc === "0.0.0.0" ? "host " + r.src : r.src + " " + r.srcWc);
          var eDstDesc = r.dst === "any" ? "any" : (r.dstWc === "0.0.0.0" ? "host " + r.dst : r.dst + " " + r.dstWc);
          printLine("    " + seq + " " + r.action + " " + r.proto + " " + eSrcDesc + " " + eDstDesc + matchTxt);
        }
      }
    }
    return true;
  }
  if (dev.type === "router" && (lower === "show ip nat translations" || lower === "sh ip nat translations" || lower === "sh ip nat tr")) {
    var trans = (dev.nat && dev.nat.translations) ? dev.nat.translations : new Array();
    if (trans.length === 0) {
      printLine("% No NAT translations active.");
      return true;
    }
    printLine("Pro Inside global          Inside local           Outside local          Outside global");
    var ti;
    for (ti = 0; ti < trans.length; ti++) {
      var tr = trans.at(ti);
      printLine("icmp " + tr.insideGlobal + "   " + tr.insideLocal + "    " + tr.outsideLocal + "      " + tr.outsideGlobal);
    }
    return true;
  }

  if (lower === "sh run" || lower === "show running-config") {
    printLine("Building configuration...\n");
    printLine("Current configuration :");
    printLine("!");
    printLine("hostname " + dev.hostname);
    printLine("!");
    if (dev.type === "router" && dev.dhcp) {
      var exi;
      for (exi = 0; exi < dev.dhcp.excluded.length; exi++) {
        var exItem = dev.dhcp.excluded.at(exi);
        if (exItem.start === exItem.end) {
          printLine("ip dhcp excluded-address " + exItem.start);
        } else {
          printLine("ip dhcp excluded-address " + exItem.start + " " + exItem.end);
        }
      }
      var dpNames = Object.keys(dev.dhcp.pools);
      var dpi;
      for (dpi = 0; dpi < dpNames.length; dpi++) {
        var dName = dpNames.at(dpi);
        var dPool = dev.dhcp.pools[dName];
        printLine("ip dhcp pool " + dName);
        if (dPool.network && dPool.mask) printLine(" network " + dPool.network + " " + dPool.mask);
        if (dPool.defaultRouter) printLine(" default-router " + dPool.defaultRouter);
        if (dPool.dnsServer) printLine(" dns-server " + dPool.dnsServer);
        printLine("!");
      }
    }

cliInput.addEventListener("paste", function(e) {
  var clip = e.clipboardData || window.clipboardData;
  if (!clip) return;
  var text = clip.getData("text");
  if (!text || (text.indexOf("\n") === -1 && text.indexOf("\r") === -1)) return;
  e.preventDefault();
  var lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (line.length > 0) {
      cliInput.value = line;
      var enterEvt = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true });
      cliInput.dispatchEvent(enterEvt);
    }
  }
});

cliInput.addEventListener("keydown", function(e) {
  var dev = getDevice();
  if (e.key === "Enter") {
    var cmd = cliInput.value;
    cliInput.value = "";
    processCommand(cmd);
    evaluateMission();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (dev.history.length > 0 && dev.historyIndex > 0) {
      dev.historyIndex--;
      cliInput.value = dev.history.at(dev.historyIndex);
    }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (dev.historyIndex < dev.history.length - 1) {
      dev.historyIndex++;
      cliInput.value = dev.history.at(dev.historyIndex);
    } else {
      dev.historyIndex = dev.history.length;
      cliInput.value = "";
    }
  }
});

/* ================= WEEK 4: MISSION AUTO-GRADER & SAVE/LOAD ================= */

var missionOpen = false;

function toggleMissionPanel() {
  missionOpen = !missionOpen;
  var drawer = document.getElementById("mission-drawer");
  if (missionOpen) {
    drawer.className = "mission-drawer";
    evaluateMission();
  } else {
    drawer.className = "mission-drawer hidden";
  }
  renderCables();
}

function switchMission(missionId) {
  currentMission = missionId || "mission1";
  var tagEl = document.querySelector(".mission-tag");
  var titleEl = document.getElementById("mission-title");
  var storyEl = document.getElementById("mission-story");

  if (currentMission === "mission6") {
    if (tagEl) tagEl.textContent = "MISSION 06";
    if (titleEl) titleEl.textContent = "Operation: NAT / PAT Overload";
    if (storyEl) storyEl.textContent = "Configure R1 Gi0/0 as 'ip nat inside' (192.168.10.1/24), Gi0/1 as 'ip nat outside' (209.165.200.225/30), create ACL 1 for 192.168.10.0/24, and enable PAT overload to reach 209.165.200.226.";
  } else if (currentMission === "mission5") {
    if (tagEl) tagEl.textContent = "MISSION 05";
    if (titleEl) titleEl.textContent = "Operation: ACL Security";
    if (storyEl) storyEl.textContent = "Configure dual uplinks on SW1, assign IPs on R1, PC1, and PC2, create a Standard or Extended ACL on R1, apply it with 'ip access-group', and block unauthorized traffic.";
  } else if (currentMission === "mission4") {
    if (tagEl) tagEl.textContent = "MISSION 04";
    if (titleEl) titleEl.textContent = "Operation: DHCP Server & Relay";
    if (storyEl) storyEl.textContent = "Exclude gateway IPs on R1, configure DHCP pools for VLAN 10 (192.168.10.0/24) and VLAN 20 (192.168.20.0/24), and renew dynamic leases on PC1 & PC2.";
  } else if (currentMission === "mission3") {
    if (tagEl) tagEl.textContent = "MISSION 03";
    if (titleEl) titleEl.textContent = "Operation: OSPF Single-Area Routing";
    if (storyEl) storyEl.textContent = "Configure dual uplinks on SW1 (VLAN 10 & 20), assign R1 interface IPs, enable OSPFv2 Process 1 with a Router-ID, and advertise both networks in Area 0.";
  } else if (currentMission === "mission2") {
    if (tagEl) tagEl.textContent = "MISSION 02";
    if (titleEl) titleEl.textContent = "Operation: Static Routing";
    if (storyEl) storyEl.textContent = "Connect R1 Gi0/0 (VLAN 10) and Gi0/1 (VLAN 20) to SW1 using dedicated access uplinks and verify full Layer 3 reachability between PC1 and PC2.";
  } else {
    if (tagEl) tagEl.textContent = "MISSION 01";
    if (titleEl) titleEl.textContent = "Operation: Router-on-a-Stick";
    if (storyEl) storyEl.textContent = "Sales (VLAN 10) and Engineering (VLAN 20) are isolated on SW1. Wire the network, configure VLANs & 802.1Q trunking, and establish inter-VLAN routing on R1.";
  }

  evaluateMission();
}

function getMissionTasks() {
  var r1 = devices["R1"];
  var sw1 = devices["SW1"];
  var pc1 = devices["PC1"].interfaces["FastEthernet0"];
  var pc2 = devices["PC2"].interfaces["FastEthernet0"];

  if (currentMission === "mission6") {
    var m6c1 = getLinkForPort("PC1", "FastEthernet0");
    var m6c2 = getLinkForPort("PC2", "FastEthernet0");
    var m6r0 = getLinkForPort("R1", "GigabitEthernet0/0");
    var m6r1 = getLinkForPort("R1", "GigabitEthernet0/1");

    var m6WiredOk = Boolean(
      m6c1 && m6c1.peerDev === "SW1" && m6c1.link.validCable &&
      m6c2 && m6c2.peerDev === "SW1" && m6c2.link.validCable &&
      m6r0 && m6r0.peerDev === "SW1" && m6r0.link.validCable &&
      m6r1 && m6r1.peerDev === "SW1" && m6r1.link.validCable
    );

    var m6SwitchOk = Boolean(
      sw1.vlans["10"] && sw1.vlans["20"] &&
      m6c1 && m6c1.peerDev === "SW1" && sw1.interfaces[m6c1.peerPort].mode === "access" && sw1.interfaces[m6c1.peerPort].accessVlan === 10 &&
      m6c2 && m6c2.peerDev === "SW1" && sw1.interfaces[m6c2.peerPort].mode === "access" && sw1.interfaces[m6c2.peerPort].accessVlan === 20 &&
      m6r0 && m6r0.peerDev === "SW1" && sw1.interfaces[m6r0.peerPort].mode === "access" && sw1.interfaces[m6r0.peerPort].accessVlan === 10 &&
      m6r1 && m6r1.peerDev === "SW1" && sw1.interfaces[m6r1.peerPort].mode === "access" && sw1.interfaces[m6r1.peerPort].accessVlan === 20
    );

    var m6Gi0 = r1.interfaces["GigabitEthernet0/0"];
    var m6Gi1 = r1.interfaces["GigabitEthernet0/1"];
    var m6IpsOk = Boolean(
      m6Gi0.adminUp && m6Gi0.ip === "192.168.10.1" &&
      m6Gi1.adminUp && m6Gi1.ip === "209.165.200.225" &&
      pc1.ip === "192.168.10.10" && pc1.gateway === "192.168.10.1" &&
      pc2.ip === "209.165.200.226" && pc2.gateway === "209.165.200.225"
    );

    var m6NatIfacesOk = Boolean(
      r1.nat &&
      r1.nat.insideIfaces.indexOf("GigabitEthernet0/0") !== -1 &&
      r1.nat.outsideIfaces.indexOf("GigabitEthernet0/1") !== -1
    );

    var m6NatRuleOk = Boolean(
      r1.acls && r1.acls["1"] && r1.acls["1"].length > 0 &&
      r1.nat && r1.nat.rules.length > 0
    );

    var m6PingOk = Boolean(
      m6WiredOk && m6SwitchOk && m6IpsOk && m6NatIfacesOk && m6NatRuleOk &&
      r1.nat.translations.length > 0
    );

    return new Array(
      { label: "Wire PC1, PC2, R1 Gi0/0, and R1 Gi0/1 to SW1", done: m6WiredOk },
      { label: "Configure VLAN 10 (LAN) & VLAN 20 (WAN) access ports on SW1", done: m6SwitchOk },
      { label: "Configure LAN (192.168.10.0/24) & WAN (209.165.200.224/30) IPs", done: m6IpsOk },
      { label: "Set 'ip nat inside' on Gi0/0 and 'ip nat outside' on Gi0/1", done: m6NatIfacesOk },
      { label: "Create ACL 1 & PAT overload ('ip nat inside source list 1 interface gi0/1 overload')", done: m6NatRuleOk },
      { label: "Ping 209.165.200.226 from PC1 & verify PAT translation", done: m6PingOk }
    );
  }

  if (currentMission === "mission5") {
    var m5c1 = getLinkForPort("PC1", "FastEthernet0");
    var m5c2 = getLinkForPort("PC2", "FastEthernet0");
    var m5r0 = getLinkForPort("R1", "GigabitEthernet0/0");
    var m5r1 = getLinkForPort("R1", "GigabitEthernet0/1");

    var m5WiredOk = Boolean(
      m5c1 && m5c1.peerDev === "SW1" && m5c1.link.validCable &&
      m5c2 && m5c2.peerDev === "SW1" && m5c2.link.validCable &&
      m5r0 && m5r0.peerDev === "SW1" && m5r0.link.validCable &&
      m5r1 && m5r1.peerDev === "SW1" && m5r1.link.validCable
    );

    var m5SwitchOk = Boolean(
      sw1.vlans["10"] && sw1.vlans["20"] &&
      m5c1 && m5c1.peerDev === "SW1" && sw1.interfaces[m5c1.peerPort].mode === "access" && sw1.interfaces[m5c1.peerPort].accessVlan === 10 &&
      m5c2 && m5c2.peerDev === "SW1" && sw1.interfaces[m5c2.peerPort].mode === "access" && sw1.interfaces[m5c2.peerPort].accessVlan === 20 &&
      m5r0 && m5r0.peerDev === "SW1" && sw1.interfaces[m5r0.peerPort].mode === "access" && sw1.interfaces[m5r0.peerPort].accessVlan === 10 &&
      m5r1 && m5r1.peerDev === "SW1" && sw1.interfaces[m5r1.peerPort].mode === "access" && sw1.interfaces[m5r1.peerPort].accessVlan === 20
    );

    var m5Gi0 = r1.interfaces["GigabitEthernet0/0"];
    var m5Gi1 = r1.interfaces["GigabitEthernet0/1"];
    var m5IpsOk = Boolean(
      m5Gi0.adminUp && m5Gi0.ip !== "unassigned" &&
      m5Gi1.adminUp && m5Gi1.ip !== "unassigned" &&
      pc1.ip !== "0.0.0.0" && pc1.gateway !== "0.0.0.0" &&
      pc2.ip !== "0.0.0.0" && pc2.gateway !== "0.0.0.0"
    );

    var m5AclRuleOk = Boolean(
      r1.acls && Object.keys(r1.acls).length > 0
    );

    var m5AppliedOk = Boolean(
      (m5Gi0.aclIn || m5Gi0.aclOut || m5Gi1.aclIn || m5Gi1.aclOut)
    );

    var m5BlockedOk = Boolean(
      m5IpsOk && m5AclRuleOk && m5AppliedOk && !canReachTarget("PC1", pc2.ip)
    );

    return new Array(
      { label: "Wire PC1, PC2, R1 Gi0/0, and R1 Gi0/1 to SW1", done: m5WiredOk },
      { label: "Configure VLAN 10 & 20 access ports on SW1", done: m5SwitchOk },
      { label: "Configure R1 interfaces & static IPs on PC1 and PC2", done: m5IpsOk },
      { label: "Create an ACL rule on R1 ('access-list <1-199> ...')", done: m5AclRuleOk },
      { label: "Apply ACL to an interface ('ip access-group <num> in/out')", done: m5AppliedOk },
      { label: "Verify ACL blocks PC1 -> PC2 ping ('ping <PC2_IP>')", done: m5BlockedOk }
    );
  }

  if (currentMission === "mission4") {
    var m4c1 = getLinkForPort("PC1", "FastEthernet0");
    var m4c2 = getLinkForPort("PC2", "FastEthernet0");
    var m4r0 = getLinkForPort("R1", "GigabitEthernet0/0");
    var m4r1 = getLinkForPort("R1", "GigabitEthernet0/1");

    var m4WiredOk = Boolean(
      m4c1 && m4c1.peerDev === "SW1" && m4c1.link.validCable &&
      m4c2 && m4c2.peerDev === "SW1" && m4c2.link.validCable &&
