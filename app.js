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
