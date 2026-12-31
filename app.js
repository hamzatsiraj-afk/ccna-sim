var currentMission = "mission1";
var dailyChallenge = {
  vlan1: 30,
  vlan2: 40,
  subnet1: "10.30.0",
  subnet2: "10.40.0",
  mask: "255.255.255.0",
  cidr: "/24"
};
function generateDailyChallenge() {
  var v1 = Math.floor(Math.random() * 40) + 10;
  var v2 = v1 + Math.floor(Math.random() * 30) + 5;
  var oct2A = Math.floor(Math.random() * 200) + 10;
  var oct2B = oct2A + 1;
  dailyChallenge.vlan1 = v1;
  dailyChallenge.vlan2 = v2;
  dailyChallenge.subnet1 = "172." + oct2A + ".0";
  dailyChallenge.subnet2 = "172." + oct2B + ".0";
  dailyChallenge.mask = "255.255.255.0";
  dailyChallenge.cidr = "/24";
}
var terminalOutput = document.getElementById("terminal-output");
var cliInput = document.getElementById("cli-input");
var promptEl = document.getElementById("prompt");
var modeBadge = document.getElementById("mode-badge");
var cablingStatus = document.getElementById("cabling-status");
var cableSvg = document.getElementById("cable-svg");
var portPicker = document.getElementById("port-picker");
var portPickerTitle = document.getElementById("port-picker-title");
var portPickerList = document.getElementById("port-picker-list");

function createRouterState(id, hostname, subtitle, leftPct, topPx) {
  var devId = id || "R1";
  var devHost = hostname || "Router";
  var ifaces = {};
  ifaces["GigabitEthernet0/0"] = { short: "Gi0/0", ip: "unassigned", mask: "", adminUp: false, isSub: false, dot1q: null, ipv6: "", hsrp: {} };
  ifaces["GigabitEthernet0/1"] = { short: "Gi0/1", ip: "unassigned", mask: "", adminUp: false, isSub: false, dot1q: null, ipv6: "", hsrp: {} };
  ifaces["GigabitEthernet0/2"] = { short: "Gi0/2", ip: "unassigned", mask: "", adminUp: false, isSub: false, dot1q: null, ipv6: "", hsrp: {} };

  return {
      id: devId,
    type: "router",
    hostname: devHost,
    subtitle: subtitle || "Router (2911)",
    leftPct: typeof leftPct === "number" ? leftPct : 44,
    topPx: typeof topPx === "number" ? topPx : 4,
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
    ipv6Routing: false,
    ipv6Routes: new Array(),
    staticRoutes: new Array(),
    history: new Array(),
    historyIndex: -1,
    lines: new Array(
      { text: "RouterOS CLI Emulator, Version 15.1", cls: "" },
      { text: "Type '?' for available commands.\n", cls: "sys-msg" }
    )
  };
}

function createSwitchState(id, hostname, subtitle, leftPct, topPx) {
  var devId = id || "SW1";
  var devHost = hostname || "Switch";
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
      adminUp: true,
      channelGroup: null,
      channelMode: ""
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
      adminUp: true,
      channelGroup: null,
      channelMode: ""
    };
  }

  var vlans = {};
  vlans["1"] = { id: 1, name: "default", status: "active", protected: true };
  vlans["1002"] = { id: 1002, name: "fddi-default", status: "act/unsup", protected: true };
  vlans["1003"] = { id: 1003, name: "token-ring-default", status: "act/unsup", protected: true };
  vlans["1004"] = { id: 1004, name: "fddinet-default", status: "act/unsup", protected: true };
  vlans["1005"] = { id: 1005, name: "trnet-default", status: "act/unsup", protected: true };

  return {
      id: devId,
    type: "switch",
    hostname: devHost,
    subtitle: subtitle || "Switch (2960)",
    leftPct: typeof leftPct === "number" ? leftPct : 44,
    topPx: typeof topPx === "number" ? topPx : 96,
    mode: "user",
    currentIface: null,
    ifaceRange: new Array(),
    currentVlan: null,
    interfaces: ifaces,
    vlans: vlans,
    stpPriority: {},
    portChannels: {},
    svis: {},
    history: new Array(),
    historyIndex: -1,
    lines: new Array(
      { text: "SwitchOS CLI Emulator, Version 15.0", cls: "" },
      { text: "Type '?' for available commands.\n", cls: "sys-msg" }
    )
  };
}

function createPCState(id, label, subtitle, leftPct, topPx, isServer) {
  var ifaces = {};
  ifaces["FastEthernet0"] = { short: "Fa0", ip: "0.0.0.0", mask: "0.0.0.0", gateway: "0.0.0.0", ipv6: "", ipv6Gateway: "", adminUp: true };

  return {
    id: id,
    type: isServer ? "server" : "pc",
    hostname: label,
    subtitle: subtitle || (isServer ? "Server" : label),
    leftPct: typeof leftPct === "number" ? leftPct : (id === "PC2" ? 68 : 20),
    topPx: typeof topPx === "number" ? topPx : 184,
    mode: "pc",
    interfaces: ifaces,
    history: new Array(),
    historyIndex: -1,
    lines: new Array(
      { text: label + (isServer ? " Enterprise Server CLI 1.0" : " Virtual PC Command Line 1.0"), cls: "" },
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

function getDeviceSvgMarkup(type) {
  if (type === "router") {
    return '<svg class="node-svg-icon" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M8 12h8M12 8v8M9 9l6 6M15 9l-6 6"></path></svg>';
  }
  if (type === "switch") {
    return '<svg class="node-svg-icon" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="3"></rect><path d="M7 10h4M13 10h4M7 14h4M13 14h4"></path></svg>';
  }
  if (type === "server") {
    return '<svg class="node-svg-icon" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="7" rx="2"></rect><rect x="4" y="14" width="16" height="7" rx="2"></rect><circle cx="8" cy="6.5" r="1"></circle><circle cx="8" cy="17.5" r="1"></circle></svg>';
  }
  return '<svg class="node-svg-icon" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"></rect><path d="M8 20h8M12 16v4"></path></svg>';
}
var dragState = {
  active: false,
  moved: false,
  devId: null,
  offsetX: 0,
  offsetY: 0,
  startX: 0,
  startY: 0
};

function startDeviceDrag(e, devId) {
  var node = document.getElementById("node-" + devId);
  var canvas = document.getElementById("canvas-area");
  if (!node || !canvas) return;
  hideDeviceTooltip();

  if (!e.touches && e.cancelable) {
    e.preventDefault();
  }

  var pt = e.touches && e.touches.length > 0 ? e.touches[0] : e;
  var nodeRect = node.getBoundingClientRect();

  dragState.active = true;
  dragState.moved = false;
  dragState.devId = devId;
  dragState.startX = pt.clientX;
  dragState.startY = pt.clientY;
  dragState.offsetX = pt.clientX - nodeRect.left;
  dragState.offsetY = pt.clientY - nodeRect.top;
}

function moveDeviceDrag(e) {
  if (!dragState.active || !dragState.devId) return;
  var pt = e.touches && e.touches.length > 0 ? e.touches[0] : e;

  if (!dragState.moved) {
    if (Math.abs(pt.clientX - dragState.startX) < 5 && Math.abs(pt.clientY - dragState.startY) < 5) {
      return;
    }
    dragState.moved = true;
  }

  if (e.cancelable) e.preventDefault();

  var node = document.getElementById("node-" + dragState.devId);
  var canvas = document.getElementById("canvas-area");
  if (!node || !canvas) return;

  var canvasRect = canvas.getBoundingClientRect();
  var maxLeft = Math.max(0, canvasRect.width - node.offsetWidth);
  var maxTop = Math.max(0, canvasRect.height - node.offsetHeight);

  var newLeftPx = Math.min(maxLeft, Math.max(0, pt.clientX - canvasRect.left - dragState.offsetX));
  var newTopPx = Math.min(maxTop, Math.max(0, pt.clientY - canvasRect.top - dragState.offsetY));

  var leftPct = canvasRect.width > 0 ? Number(((newLeftPx / canvasRect.width) * 100).toFixed(2)) : 40;
  node.style.left = leftPct + "%";
  node.style.top = Math.round(newTopPx) + "px";

  if (devices[dragState.devId]) {
    devices[dragState.devId].leftPct = leftPct;
    devices[dragState.devId].topPx = Math.round(newTopPx);
  }

  renderCables();
}

function endDeviceDrag() {
  if (!dragState.active) return;
  dragState.active = false;
  if (dragState.moved) {
    setTimeout(function() {
      dragState.moved = false;
    }, 60);
  }
}

document.addEventListener("mousemove", moveDeviceDrag);
document.addEventListener("mouseup", endDeviceDrag);
document.addEventListener("touchmove", moveDeviceDrag, { passive: false });
document.addEventListener("touchend", endDeviceDrag);

function getConnectedAccessVlan(devId) {
  var dev = devices[devId];
  if (!dev || (dev.type !== "pc" && dev.type !== "server")) return null;
  var lkInfo = getLinkForPort(devId, "FastEthernet0");
  if (!lkInfo || !lkInfo.peerDev || !devices[lkInfo.peerDev]) return null;
  var peer = devices[lkInfo.peerDev];
  if (peer.type !== "switch" || !peer.interfaces || !peer.interfaces[lkInfo.peerPort]) return null;
  var swPort = peer.interfaces[lkInfo.peerPort];
  if (swPort.mode === "trunk") return null;
  return swPort.accessVlan || 1;
}

function getVlanRingClass(devId) {
  var vlan = getConnectedAccessVlan(devId);
  if (!vlan || vlan === 1) return "";
  if (vlan === 10) return "vlan-ring-10";
  if (vlan === 20) return "vlan-ring-20";
  if (vlan === 30) return "vlan-ring-30";
  if (vlan === 99) return "vlan-ring-99";
  return "vlan-ring-custom";
}

function escapeHtmlBasic(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showDeviceTooltip(devId) {
  var tip = document.getElementById("device-tooltip");
  var node = document.getElementById("node-" + devId);
  var canvas = document.getElementById("canvas-area");
  var dev = devices[devId];
  if (!tip || !node || !canvas || !dev) return;

  var html = '<div class="tt-header">' +
    '<span class="tt-title">' + escapeHtmlBasic(dev.id) + (dev.hostname && dev.hostname !== dev.id ? " (" + escapeHtmlBasic(dev.hostname) + ")" : "") + '</span>' +
    '<span class="tt-type">' + escapeHtmlBasic(dev.type) + '</span>' +
  '</div>';

  var ipRows = new Array();
  if (dev.type === "pc" || dev.type === "server") {
    var nic = dev.interfaces["FastEthernet0"];
    var ipVal = (nic && nic.ip && nic.ip !== "0.0.0.0") ? nic.ip : "unassigned";
    ipRows.push("IPv4: " + ipVal + (nic && nic.gateway && nic.gateway !== "0.0.0.0" ? " (GW " + nic.gateway + ")" : ""));
    if (nic && nic.ipv6) {
      ipRows.push("IPv6: " + nic.ipv6);
    }
    var accVlan = getConnectedAccessVlan(devId);
    ipRows.push("VLAN: " + (accVlan ? accVlan : "Unlinked"));
  } else if (dev.type === "router") {
    var rKeys = Object.keys(dev.interfaces || {});
    var ri;
    for (ri = 0; ri < rKeys.length; ri++) {
      var rk = rKeys.at(ri);
      var rItf = dev.interfaces[rk];
      if (rItf.ip && rItf.ip !== "unassigned") {
        ipRows.push(rItf.short + ": " + rItf.ip);
      }
      if (rItf.ipv6) {
        ipRows.push(rItf.short + ": " + rItf.ipv6);
      }
      if (rItf.hsrp) {
        var gKeys = Object.keys(rItf.hsrp);
        var gi;
        for (gi = 0; gi < gKeys.length; gi++) {
          var gObj = rItf.hsrp[gKeys.at(gi)];
          if (gObj && gObj.vip) {
            ipRows.push("HSRP G" + gKeys.at(gi) + " VIP: " + gObj.vip + " (P" + (typeof gObj.priority === "number" ? gObj.priority : 100) + ")");
          }
        }
      }
    }
    if (ipRows.length === 0) ipRows.push("IP: unassigned");
  } else if (dev.type === "switch") {
    var swVlanKeys = Object.keys(dev.vlans || {});
    var customVlans = new Array();
    var vi;
    for (vi = 0; vi < swVlanKeys.length; vi++) {
      var vk = swVlanKeys.at(vi);
      if (vk !== "1002" && vk !== "1003" && vk !== "1004" && vk !== "1005") {
        customVlans.push(vk);
      }
    }
    ipRows.push("VLANs: " + (customVlans.length > 0 ? customVlans.join(", ") : "1"));
    if (dev.svis) {
      var sviKeys = Object.keys(dev.svis);
      var sviIdx;
      for (sviIdx = 0; sviIdx < sviKeys.length; sviIdx++) {
        var sv = dev.svis[sviKeys.at(sviIdx)];
        if (sv && sv.ip && sv.ip !== "unassigned") {
          ipRows.push("Vlan" + sviKeys.at(sviIdx) + ": " + sv.ip);
        }
      }
    }
    if (dev.portChannels) {
      var poKeys = Object.keys(dev.portChannels);
      var poi;
      for (poi = 0; poi < poKeys.length; poi++) {
        var poId = poKeys.at(poi);
        ipRows.push("Po" + poId + ": LACP (" + dev.portChannels[poId].members.length + " mbrs)");
      }
    }
  }

  var rowIdx;
  for (rowIdx = 0; rowIdx < ipRows.length && rowIdx < 6; rowIdx++) {
    html += '<div class="tt-row">' + escapeHtmlBasic(ipRows.at(rowIdx)) + '</div>';
  }

  var pills = new Array();
  var ifKeys = Object.keys(dev.interfaces || {});
  var ii;
  for (ii = 0; ii < ifKeys.length; ii++) {
    var ifName = ifKeys.at(ii);
    var ifObj = dev.interfaces[ifName];
    var isConnected = isPortUsed(devId, ifName);
    var isInteresting = isConnected || ifObj.isSub || (ifName.indexOf("Port-channel") === 0) || (dev.type === "router") || (dev.type === "pc") || (dev.type === "server");
    if (!isInteresting) continue;
    var physUp = isInterfacePhysicallyUp(devId, ifName);
    var pCls = "down";
    var pState = "DN";
    if (!ifObj.adminUp) {
      pCls = "admin";
      pState = "ADM";
    } else if (physUp || (ifName.indexOf("Port-channel") === 0 && ifObj.adminUp)) {
      pCls = "up";
      pState = "UP";
    }
    var lbl = (ifObj.short || ifName) + ":" + pState;
    if (dev.type === "switch" && ifObj.mode === "trunk") {
      lbl += "(T)";
    } else if (dev.type === "switch" && ifObj.accessVlan && ifObj.accessVlan !== 1) {
      lbl += "(V" + ifObj.accessVlan + ")";
    }
    pills.push('<span class="tt-if-pill ' + pCls + '">' + escapeHtmlBasic(lbl) + '</span>');
  }
  if (pills.length > 0) {
    html += '<div class="tt-ifaces">' + pills.slice(0, 10).join("") + '</div>';
  }

  tip.innerHTML = html;
  tip.className = "device-tooltip";

  var canvasRect = canvas.getBoundingClientRect();
  var nodeRect = node.getBoundingClientRect();
  var tipW = tip.offsetWidth || 210;
  var tipH = tip.offsetHeight || 90;

  var relLeft = nodeRect.left - canvasRect.left + (nodeRect.width / 2) - (tipW / 2);
  if (relLeft < 6) relLeft = 6;
  if (relLeft + tipW > canvasRect.width - 6) relLeft = Math.max(6, canvasRect.width - tipW - 6);

  var relTop = nodeRect.bottom - canvasRect.top + 6;
  if (relTop + tipH > canvasRect.height - 6) {
    relTop = nodeRect.top - canvasRect.top - tipH - 6;
    if (relTop < 6) relTop = 6;
  }

  tip.style.left = Math.round(relLeft) + "px";
  tip.style.top = Math.round(relTop) + "px";
}

function hideDeviceTooltip() {
  var tip = document.getElementById("device-tooltip");
  if (tip) tip.className = "device-tooltip hidden";
}

var canvasAreaEl = document.getElementById("canvas-area");
if (canvasAreaEl) {
  canvasAreaEl.addEventListener("click", function(e) {
    if (e.target === canvasAreaEl || e.target.id === "cable-svg") {
      hideDeviceTooltip();
    }
  });
}

function renderTopologyUI() {
  var canvas = document.getElementById("canvas-area");
  if (!canvas) return;

  var oldNodes = canvas.querySelectorAll(".device-node");
  var oi;
  for (oi = 0; oi < oldNodes.length; oi++) {
    oldNodes[oi].remove();
  }

  var devIds = Object.keys(devices);
  var pickerEl = document.getElementById("port-picker");
  var i;
  for (i = 0; i < devIds.length; i++) {
    var id = devIds.at(i);
    var dev = devices[id];
    var div = document.createElement("div");
    div.id = "node-" + id;
    div.className = "device-node " + dev.type + "-node";
    div.style.left = (typeof dev.leftPct === "number" ? dev.leftPct : 40) + "%";
    div.style.top = (typeof dev.topPx === "number" ? dev.topPx : 40) + "px";
    div.setAttribute("tabindex", "0");
    div.setAttribute("onclick", "handleNodeClick('" + id + "')");
    div.setAttribute("onmousedown", "startDeviceDrag(event, '" + id + "')");
    div.setAttribute("ontouchstart", "startDeviceDrag(event, '" + id + "')");
    div.setAttribute("onmouseenter", "showDeviceTooltip('" + id + "')");
    div.setAttribute("onmouseleave", "hideDeviceTooltip()");
    div.setAttribute("onfocus", "showDeviceTooltip('" + id + "')");
    div.setAttribute("onblur", "hideDeviceTooltip()");

    var vlanTagHtml = "";
    var vNum = getConnectedAccessVlan(id);
    if (vNum && vNum !== 1) {
      vlanTagHtml = '<span class="node-vlan-tag">V' + vNum + '</span>';
    }

    div.innerHTML = getDeviceSvgMarkup(dev.type) +
      '<div class="node-info">' +
        '<div class="node-icon">' + id + vlanTagHtml + '</div>' +
        '<div class="node-name">' + (dev.subtitle || dev.hostname) + '</div>' +
      '</div>';
    if (pickerEl) {
      canvas.insertBefore(div, pickerEl);
    } else {
      canvas.appendChild(div);
    }
  }

  var switcher = document.querySelector(".device-switcher");
  if (switcher) {
    switcher.innerHTML = "";
    for (i = 0; i < devIds.length; i++) {
      var sid = devIds.at(i);
      var btn = document.createElement("button");
      btn.id = "btn-" + sid;
      btn.className = sid === activeDeviceId ? "device-btn active" : "device-btn";
      btn.textContent = sid;
      btn.setAttribute("onclick", "switchDevice('" + sid + "')");
      switcher.appendChild(btn);
    }
  }

  updateNodeHighlights();
}

function updateNodeHighlights() {
  var devIds = Object.keys(devices);
  var i;
  for (i = 0; i < devIds.length; i++) {
    var id = devIds.at(i);
    var node = document.getElementById("node-" + id);
    if (!node) continue;
    var baseCls = "device-node " + devices[id].type + "-node";
    var ringCls = getVlanRingClass(id);
    if (ringCls) {
      baseCls += " " + ringCls;
    }
    if (pendingCable && pendingCable.devA === id) {
      baseCls += " cable-source";
    } else if (id === activeDeviceId) {
      baseCls += " selected-node";
    }
    node.className = baseCls;

    var iconEl = node.querySelector(".node-icon");
    if (iconEl) {
      var vNum = getConnectedAccessVlan(id);
      var vTag = (vNum && vNum !== 1) ? '<span class="node-vlan-tag">V' + vNum + '</span>' : "";
      iconEl.innerHTML = id + vTag;
    }
  }
}


function isPortUsed(devId, portName) {
  var normTarget = String(portName || "").toLowerCase().replace("gigabitethernet", "gi").replace("fastethernet", "fa");
  var i;
  for (i = 0; i < links.length; i++) {
    var lk = links[i];
    var pA = String(lk.portA || "").toLowerCase().replace("gigabitethernet", "gi").replace("fastethernet", "fa");
    var pB = String(lk.portB || "").toLowerCase().replace("gigabitethernet", "gi").replace("fastethernet", "fa");
    if (lk.devA === devId && pA === normTarget) return true;
    if (lk.devB === devId && pB === normTarget) return true;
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
  if (!dev || !dev.interfaces) return false;
  var itf = dev.interfaces[ifaceName];
  if (!itf) return false;
  if (ifaceName.indexOf("Port-channel") === 0 && dev.portChannels) {
    var poNum = ifaceName.substring(12);
    var po = dev.portChannels[poNum];
    if (!po || !po.members || po.members.length === 0) return false;
    var mi;
    for (mi = 0; mi < po.members.length; mi++) {
      if (isInterfacePhysicallyUp(devId, po.members.at(mi))) return true;
    }
    return false;
  }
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
    if (dragState.moved) return;
  if (currentTool === "select") {
    switchDevice(devId);
    showDeviceTooltip(devId);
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

function findFreeDevicePort(devId) {
  var dev = devices[devId];
  if (!dev || !dev.interfaces) return "";
  var ifKeys = Object.keys(dev.interfaces);
  var i;
  for (i = 0; i < ifKeys.length; i++) {
    var ifName = ifKeys[i];
    if (ifName.indexOf(".") !== -1) continue;
    if (ifName.toLowerCase().indexOf("vlan") === 0) continue;
    if (ifName.toLowerCase().indexOf("port-channel") === 0) continue;
    if (!isPortUsed(devId, ifName)) return ifName;
  }
  return "";
}

function hasAnyLink(devId) {
  var i;
  for (i = 0; i < links.length; i++) {
    if (links[i].devA === devId || links[i].devB === devId) return true;
  }
  return false;
}

function universalAutoWireExtraDevices() {
  var devIds = Object.keys(devices);
  var switches = new Array();
  var routers = new Array();
  var pcs = new Array();

  for (var i = 0; i < devIds.length; i++) {
    var dKey = devIds[i];
    var dObj = devices[dKey];
    if (dObj.type === "switch") switches.push(dKey);
    else if (dObj.type === "router") routers.push(dKey);
    else if (dObj.type === "pc" || dObj.type === "server") pcs.push(dKey);
  }

  for (var s = 0; s < switches.length; s++) {
    var swId = switches[s];
    if (hasAnyLink(swId)) continue;
    var swOwnPort = findFreeDevicePort(swId);
    if (!swOwnPort) continue;
    var wiredSw = false;
    for (var su = 0; su < switches.length; su++) {
      var candSw = switches[su];
      if (candSw === swId) continue;
      var candSwPort = findFreeDevicePort(candSw);
      if (candSwPort) {
        links.push({ devA: swId, portA: swOwnPort, devB: candSw, portB: candSwPort, cableType: "crossover", validCable: true });
        wiredSw = true;
        break;
      }
    }
    if (!wiredSw) {
      for (var sr = 0; sr < routers.length; sr++) {
        var candR = routers[sr];
        var candRPort = findFreeDevicePort(candR);
        if (candRPort) {
          links.push({ devA: swId, portA: swOwnPort, devB: candR, portB: candRPort, cableType: "straight", validCable: true });
          wiredSw = true;
          break;
        }
      }
    }
  }

  for (var r = 0; r < routers.length; r++) {
    var rId = routers[r];
    if (hasAnyLink(rId)) continue;
    var rOwnPort = findFreeDevicePort(rId);
    if (!rOwnPort) continue;
    var rWired = false;
    for (var swR = 0; swR < switches.length; swR++) {
      var candRSw = switches[swR];
      var swFree = findFreeDevicePort(candRSw);
      if (swFree) {
        links.push({ devA: rId, portA: rOwnPort, devB: candRSw, portB: swFree, cableType: "straight", validCable: true });
        rWired = true;
        break;
      }
    }
    if (!rWired) {
      for (var rr = 0; rr < routers.length; rr++) {
        var peerR = routers[rr];
        if (peerR === rId) continue;
        var peerRPort = findFreeDevicePort(peerR);
        if (peerRPort) {
          links.push({ devA: rId, portA: rOwnPort, devB: peerR, portB: peerRPort, cableType: "crossover", validCable: true });
          rWired = true;
          break;
        }
      }
    }
  }

  for (var pc = 0; pc < pcs.length; pc++) {
    var pcId = pcs[pc];
    if (hasAnyLink(pcId)) continue;
    var pcOwnPort = findFreeDevicePort(pcId) || "FastEthernet0";
    var pcWired = false;
    for (var swIdx = 0; swIdx < switches.length; swIdx++) {
      var candidateSw = switches[swIdx];
      var chosenPort = findFreeDevicePort(candidateSw);
      if (chosenPort) {
        links.push({ devA: pcId, portA: pcOwnPort, devB: candidateSw, portB: chosenPort, cableType: "straight", validCable: true });
        if (devices[candidateSw] && devices[candidateSw].interfaces[chosenPort]) {
          devices[candidateSw].interfaces[chosenPort].mode = "access";
        }
        pcWired = true;
        break;
      }
    }
    if (!pcWired) {
      for (var rPc = 0; rPc < routers.length; rPc++) {
        var candPcRtr = routers[rPc];
        var freeRPort = findFreeDevicePort(candPcRtr);
        if (freeRPort) {
          links.push({ devA: pcId, portA: pcOwnPort, devB: candPcRtr, portB: freeRPort, cableType: "crossover", validCable: true });
          pcWired = true;
          break;
        }
      }
    }
  }
}



function finishAutoWire(statusMsg) {
  universalAutoWireExtraDevices();
  setTool("select");
  renderCables();
  cablingStatus.textContent = statusMsg;
  evaluateMission();
}

function autoWireLab() {
  links = new Array();
  if (currentMission === "boot1") {
    links.push({ devA: "PC1", portA: "FastEthernet0", devB: "PC2", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    finishAutoWire("Auto-wired Boot Lab 0.1 & extra devices (Crossover)");
    return;
  }
  if (currentMission === "boot2") {
    links.push({ devA: "PC1", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "PC2", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/2", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Boot Lab 0.2: PC1->Fa0/1, PC2->Fa0/2 (Straight)");
    return;
  }
  if (currentMission === "boot3") {
    links.push({ devA: "PC1", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "SW1", portA: "GigabitEthernet0/1", devB: "R1", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Boot Lab 0.3: PC1 -> SW1 -> R1 Gi0/0 (Straight)");
    return;
  }  if (currentMission === "sandbox") {
    finishAutoWire("Sandbox Auto-Wired: Connected all routers, switches, PCs, and servers!");
    return;
  }
  if (currentMission === "ticket110") {
    links.push({ devA: "Staff-PC", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Guest-PC", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/11", cableType: "straight", validCable: true });
    links.push({ devA: "DMZ-Web-Srv", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/20", cableType: "straight", validCable: true });
    links.push({ devA: "Core-SW", portA: "GigabitEthernet0/1", devB: "Edge-FW-RTR", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
    links.push({ devA: "Edge-FW-RTR", portA: "GigabitEthernet0/1", devB: "ISP-Client", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    finishAutoWire("Auto-wired Ticket #110: Staff, Guest, DMZ Web -> Core-SW -> Edge-FW-RTR <-> ISP-Client");
    return;
  }
  if (currentMission === "ticket111") {
    links.push({ devA: "Cloud-ISP-Srv", portA: "FastEthernet0", devB: "HQ-Border-RTR", portB: "GigabitEthernet0/0", cableType: "crossover", validCable: true });
    links.push({ devA: "HQ-Border-RTR", portA: "GigabitEthernet0/1", devB: "Branch-Area10-RTR", portB: "GigabitEthernet0/0", cableType: "crossover", validCable: true });
    links.push({ devA: "Branch-Area10-RTR", portA: "GigabitEthernet0/1", devB: "Area10-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Branch-User-PC", portA: "FastEthernet0", devB: "Area10-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #111: Cloud <-> HQ-Border <-> Branch-RTR -> Area10-SW -> Branch-User-PC");
    return;
  }
  if (currentMission === "ticket112") {
    links.push({ devA: "Dist-RTR", portA: "GigabitEthernet0/0", devB: "Access-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "HR-PC1", portA: "FastEthernet0", devB: "Access-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "HR-PC2", portA: "FastEthernet0", devB: "Access-SW", portB: "FastEthernet0/2", cableType: "straight", validCable: true });
    links.push({ devA: "Rogue-PC", portA: "FastEthernet0", devB: "Access-SW", portB: "FastEthernet0/11", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #112: Dist-RTR -> Access-SW -> HR-PC1, HR-PC2, Rogue-PC");
    return;
  }
  if (currentMission === "ticket113") {
    links.push({ devA: "Admin-PC", portA: "FastEthernet0", devB: "Mgmt-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Syslog-NTP-Srv", portA: "FastEthernet0", devB: "Mgmt-SW", portB: "FastEthernet0/20", cableType: "straight", validCable: true });
    links.push({ devA: "Mgmt-SW", portA: "GigabitEthernet0/1", devB: "Core-RTR", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #113: Admin-PC & Syslog-NTP-Srv -> Mgmt-SW -> Core-RTR");
    return;
  }
  if (currentMission === "ticket106") {
    links.push({ devA: "Core-SW1", portA: "GigabitEthernet0/1", devB: "Dist-SW2", portB: "GigabitEthernet0/1", cableType: "crossover", validCable: true });
    links.push({ devA: "Core-SW1", portA: "GigabitEthernet0/2", devB: "Dist-SW2", portB: "GigabitEthernet0/2", cableType: "crossover", validCable: true });
    links.push({ devA: "Eng-PC1", portA: "FastEthernet0", devB: "Core-SW1", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Eng-PC2", portA: "FastEthernet0", devB: "Dist-SW2", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #106: Dual Crossover Gi0/1-2 (LACP bundle) + Eng-PC1 & Eng-PC2");
    return;
  }
  if (currentMission === "ticket107") {
    links.push({ devA: "R1-Active", portA: "GigabitEthernet0/0", devB: "Core-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "R2-Standby", portA: "GigabitEthernet0/0", devB: "Core-SW", portB: "GigabitEthernet0/2", cableType: "straight", validCable: true });
    links.push({ devA: "R1-Active", portA: "GigabitEthernet0/1", devB: "Core-SW", portB: "FastEthernet0/2", cableType: "straight", validCable: true });
    links.push({ devA: "R2-Standby", portA: "GigabitEthernet0/1", devB: "Core-SW", portB: "FastEthernet0/3", cableType: "straight", validCable: true });
    links.push({ devA: "Finance-PC", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Cloud-Srv", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/20", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #107 (HSRP): R1-Active & R2-Standby -> Core-SW -> Finance-PC & Cloud-Srv");
    return;
  }
  if (currentMission === "ticket108") {
    links.push({ devA: "Branch-RTR", portA: "GigabitEthernet0/0", devB: "Cloud-RTR", portB: "GigabitEthernet0/0", cableType: "crossover", validCable: true });
    links.push({ devA: "Branch-RTR", portA: "GigabitEthernet0/1", devB: "Dev-PC1", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    links.push({ devA: "Cloud-RTR", portA: "GigabitEthernet0/1", devB: "Cloud-App-Srv", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    finishAutoWire("Auto-wired Ticket #108 (IPv6 Dual-Stack): Dev-PC1 <-> Branch-RTR <-> Cloud-RTR <-> Cloud-App-Srv");
    return;
  }
  if (currentMission === "ticket109") {
    links.push({ devA: "HQ-RTR", portA: "GigabitEthernet0/0", devB: "Floor2-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "User-PC1", portA: "FastEthernet0", devB: "Floor2-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "User-PC2", portA: "FastEthernet0", devB: "Floor2-SW", portB: "FastEthernet0/2", cableType: "straight", validCable: true });
    links.push({ devA: "Print-Srv", portA: "FastEthernet0", devB: "Floor2-SW", portB: "FastEthernet0/3", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #109 (Detective): HQ-RTR <-> Floor2-SW <-> User-PC1, User-PC2, Print-Srv");
    return;
  }
  if (currentMission === "ticket103") {
    links.push({ devA: "Nurse-PC", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Guest-PC", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/11", cableType: "straight", validCable: true });
    links.push({ devA: "EHR-Srv", portA: "FastEthernet0", devB: "Core-SW", portB: "FastEthernet0/20", cableType: "straight", validCable: true });
    links.push({ devA: "Core-SW", portA: "GigabitEthernet0/1", devB: "Edge-RTR", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
    links.push({ devA: "Edge-RTR", portA: "GigabitEthernet0/1", devB: "ISP-Srv", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    finishAutoWire("Auto-wired Ticket #103 (6 Devices): Hospital LAN -> Core-SW -> Edge-RTR <-> ISP-Srv");
    return;
  }
  if (currentMission === "ticket104") {
    links.push({ devA: "HQ-RTR", portA: "GigabitEthernet0/0", devB: "Branch-RTR", portB: "GigabitEthernet0/0", cableType: "crossover", validCable: true });
    links.push({ devA: "HQ-RTR", portA: "GigabitEthernet0/1", devB: "HQ-Srv", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    links.push({ devA: "Branch-RTR", portA: "GigabitEthernet0/1", devB: "Branch-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Branch-SW", portA: "FastEthernet0/1", devB: "Branch-PC1", portB: "FastEthernet0", cableType: "straight", validCable: true });
    links.push({ devA: "Branch-SW", portA: "FastEthernet0/11", devB: "Branch-PC2", portB: "FastEthernet0", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #104 (6 Devices): HQ-Srv <-> HQ-RTR <-> Branch-RTR -> Branch-SW -> PCs");
    return;
  }
  if (currentMission === "ticket105") {
    links.push({ devA: "Core-SW1", portA: "GigabitEthernet0/1", devB: "Dist-SW2", portB: "GigabitEthernet0/1", cableType: "crossover", validCable: true });
    links.push({ devA: "Core-SW1", portA: "GigabitEthernet0/2", devB: "Access-SW3", portB: "GigabitEthernet0/1", cableType: "crossover", validCable: true });
    links.push({ devA: "Dist-SW2", portA: "GigabitEthernet0/2", devB: "Access-SW3", portB: "GigabitEthernet0/2", cableType: "crossover", validCable: true });
    links.push({ devA: "Access-SW3", portA: "FastEthernet0/1", devB: "Admin-PC", portB: "FastEthernet0", cableType: "straight", validCable: true });
    links.push({ devA: "Access-SW3", portA: "FastEthernet0/2", devB: "Staff-PC", portB: "FastEthernet0", cableType: "straight", validCable: true });
    links.push({ devA: "Core-SW1", portA: "FastEthernet0/1", devB: "Web-Srv", portB: "FastEthernet0", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #105 (6 Devices): STP Triangle + Admin-PC, Staff-PC, Web-Srv");
    return;
  }
  if (currentMission === "ticket101") {
    links.push({ devA: "Sales-PC", portA: "FastEthernet0", devB: "Office-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "HR-PC", portA: "FastEthernet0", devB: "Office-SW", portB: "FastEthernet0/11", cableType: "straight", validCable: true });
    links.push({ devA: "File-Srv", portA: "FastEthernet0", devB: "Office-SW", portB: "FastEthernet0/20", cableType: "straight", validCable: true });
    links.push({ devA: "Office-SW", portA: "GigabitEthernet0/1", devB: "HQ-RTR", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Ticket #101 (5 Devices): Sales-PC, HR-PC, File-Srv -> Office-SW -> HQ-RTR");
    return;
  }
  if (currentMission === "ticket102") {
    links.push({ devA: "Branch-PC1", portA: "FastEthernet0", devB: "Branch-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Branch-PC2", portA: "FastEthernet0", devB: "Branch-SW", portB: "FastEthernet0/11", cableType: "straight", validCable: true });
    links.push({ devA: "Branch-SW", portA: "GigabitEthernet0/1", devB: "Branch-RTR", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
    links.push({ devA: "Branch-RTR", portA: "GigabitEthernet0/1", devB: "HQ-Core-RTR", portB: "GigabitEthernet0/1", cableType: "crossover", validCable: true });
    links.push({ devA: "HQ-Core-RTR", portA: "GigabitEthernet0/0", devB: "App-Srv", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    finishAutoWire("Auto-wired Ticket #102 (6 Devices): Branch LAN -> Branch-RTR <-> HQ-Core-RTR <-> App-Srv");
    return;
  }
  if (currentMission === "mission2" || currentMission === "mission3" || currentMission === "mission4" || currentMission === "mission5" || currentMission === "mission6") {
    links.push({ devA: "PC1", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "PC2", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/11", cableType: "straight", validCable: true });
    links.push({ devA: "SW1", portA: "GigabitEthernet0/1", devB: "R1", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
    links.push({ devA: "SW1", portA: "GigabitEthernet0/2", devB: "R1", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    finishAutoWire("Auto-wired Dual-Uplink Lab (4 Straight-Through cables + extra devices)");
    return;
  }
  links.push({ devA: "PC1", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
  links.push({ devA: "PC2", portA: "FastEthernet0", devB: "SW1", portB: "FastEthernet0/11", cableType: "straight", validCable: true });
  links.push({ devA: "SW1", portA: "GigabitEthernet0/1", devB: "R1", portB: "GigabitEthernet0/0", cableType: "straight", validCable: true });
  finishAutoWire("Auto-wired Lab & extra devices!");
}
function drawPortBadge(svg, ns, cx, cy, label, isUp) {
  var width = Math.max(32, label.length * 6.5 + 10);
  var height = 16;

  var rect = document.createElementNS(ns, "rect");
  rect.setAttribute("x", cx - width / 2);
  rect.setAttribute("y", cy - height / 2);
  rect.setAttribute("width", width);
  rect.setAttribute("height", height);
  rect.setAttribute("rx", "5");
  rect.setAttribute("fill", "#0f172a");
  rect.setAttribute("stroke", isUp ? "#10b981" : "#f87171");
  rect.setAttribute("stroke-width", "1.2");
  svg.appendChild(rect);

  var txt = document.createElementNS(ns, "text");
  txt.setAttribute("x", cx);
  txt.setAttribute("y", cy + 3.5);
  txt.setAttribute("text-anchor", "middle");
  txt.setAttribute("fill", isUp ? "#6ee7b7" : "#fca5a5");
  txt.setAttribute("font-size", "10");
  txt.setAttribute("font-weight", "600");
  txt.setAttribute("font-family", "Consolas, monospace");
  txt.textContent = label;
  svg.appendChild(txt);
}

function computeStpPortStates() {
  var result = {};
  var allDevKeys = Object.keys(devices);
  var switchIds = new Array();
  var si;
  for (si = 0; si < allDevKeys.length; si++) {
    var kId = allDevKeys.at(si);
    if (devices[kId] && devices[kId].type === "switch") {
      switchIds.push(kId);
    }
  }
  if (switchIds.length < 2) return result;

  var vId = "1";
  var refSw = devices[switchIds.at(0)];
  if (refSw && refSw.vlans && refSw.vlans["10"]) {
    vId = "10";
  } else {
    for (si = 0; si < switchIds.length; si++) {
      var vks = Object.keys(devices[switchIds.at(si)].vlans || {});
      var vi;
      for (vi = 0; vi < vks.length; vi++) {
        var cand = vks.at(vi);
        if (cand !== "1" && cand !== "1002" && cand !== "1003" && cand !== "1004" && cand !== "1005") {
          vId = cand;
          break;
        }
      }
      if (vId !== "1") break;
    }
  }

  var rootId = switchIds.at(0);
  var bestScore = 999999999;
  for (si = 0; si < switchIds.length; si++) {
    var swCandidate = devices[switchIds.at(si)];
    var baseP = (swCandidate.stpPriority && typeof swCandidate.stpPriority[vId] === "number") ? swCandidate.stpPriority[vId] : 32768;
    var score = (baseP + Number(vId)) * 100 + si;
    if (score < bestScore) {
      bestScore = score;
      rootId = switchIds.at(si);
    }
  }

  for (si = 0; si < switchIds.length; si++) {
    var swId = switchIds.at(si);
    var swDev = devices[swId];
    var isRoot = (swId === rootId);
    var myBasePrio = (swDev.stpPriority && typeof swDev.stpPriority[vId] === "number") ? swDev.stpPriority[vId] : 32768;
    var myScore = (myBasePrio + Number(vId)) * 100 + si;
    var rootPortPicked = false;
    var ifKeys = Object.keys(swDev.interfaces || {});
    var ii;
    for (ii = 0; ii < ifKeys.length; ii++) {
      var ifName = ifKeys.at(ii);
      if (ifName.indexOf("Port-channel") === 0) continue;
      if (!isInterfacePhysicallyUp(swId, ifName)) continue;
      var peerDevId = "";
      var li;
      for (li = 0; li < links.length; li++) {
        var lObj = links.at(li);
        if (!lObj.validCable) continue;
        if (lObj.devA === swId && lObj.portA === ifName) peerDevId = lObj.devB;
        if (lObj.devB === swId && lObj.portB === ifName) peerDevId = lObj.devA;
      }
      if (!peerDevId || !devices[peerDevId] || devices[peerDevId].type !== "switch") continue;
      var roleSts = "Desg FWD";
      if (isLacpPortBundled(swId, ifName)) {
        roleSts = isRoot ? "Desg FWD" : "Root FWD";
      } else if (!isRoot) {
        if (peerDevId === rootId && !rootPortPicked) {
          roleSts = "Root FWD";
          rootPortPicked = true;
        } else {
          var peerIdx = switchIds.indexOf(peerDevId);
          var peerDev = devices[peerDevId];
          var peerBaseP = (peerDev.stpPriority && typeof peerDev.stpPriority[vId] === "number") ? peerDev.stpPriority[vId] : 32768;
          var peerScore = (peerBaseP + Number(vId)) * 100 + peerIdx;
          if (peerScore < myScore) {
            roleSts = "Altn BLK";
          }
        }
      }
      result[swId + "::" + ifName] = roleSts;
    }
  }
  return result;
}

function drawStpBadge(svg, ns, cx, cy, roleSts) {
  var isBlk = roleSts.indexOf("BLK") !== -1;
  var label = isBlk ? "BLK" : "FWD";
  var color = isBlk ? "#f59e0b" : "#10b981";
  var textColor = isBlk ? "#fef3c7" : "#d1fae5";
  var width = 28;
  var height = 13;

  var rect = document.createElementNS(ns, "rect");
  rect.setAttribute("x", cx - width / 2);
  rect.setAttribute("y", cy - height / 2);
  rect.setAttribute("width", width);
  rect.setAttribute("height", height);
  rect.setAttribute("rx", "6.5");
  rect.setAttribute("fill", isBlk ? "rgba(120, 53, 15, 0.92)" : "rgba(6, 78, 59, 0.92)");
  rect.setAttribute("stroke", color);
  rect.setAttribute("stroke-width", "1.1");
  svg.appendChild(rect);

  var txt = document.createElementNS(ns, "text");
  txt.setAttribute("x", cx);
  txt.setAttribute("y", cy + 3);
  txt.setAttribute("text-anchor", "middle");
  txt.setAttribute("fill", textColor);
  txt.setAttribute("font-size", "8.5");
  txt.setAttribute("font-weight", "700");
  txt.setAttribute("font-family", "Consolas, monospace");
  txt.textContent = label;
  svg.appendChild(txt);
}

function renderCables() {
  var canvasEl = document.getElementById("canvas-area");
  if (!canvasEl) return;
  var svgEl = document.getElementById("cable-svg");
  var ns = "http://w3.org" + "/2000/svg";
  if (!svgEl) {
    svgEl = document.createElementNS(ns, "svg");
    svgEl.id = "cable-svg";
    svgEl.setAttribute("class", "cable-svg");
    canvasEl.insertBefore(svgEl, canvasEl.firstChild);
  }
  cableSvg = svgEl;
  cableSvg.innerHTML = "";
  var canvasRect = canvasEl.getBoundingClientRect();
  var stpMap = computeStpPortStates();

  var i;
  for (i = 0; i < links.length; i++) {
    var lk = links.at(i);
    var nodeA = document.getElementById("node-" + lk.devA);
    var nodeB = document.getElementById("node-" + lk.devB);
    if (!nodeA || !nodeB) continue;

    var elA = nodeA.getBoundingClientRect();
    var elB = nodeB.getBoundingClientRect();

    var cxA = elA.left - canvasRect.left + elA.width / 2;
    var cyA = elA.top - canvasRect.top + elA.height / 2;
    var cxB = elB.left - canvasRect.left + elB.width / 2;
    var cyB = elB.top - canvasRect.top + elB.height / 2;

    var dx = cxB - cxA;
    var dy = cyB - cyA;

    var x1 = cxA;
    var y1 = cyA;
    var x2 = cxB;
    var y2 = cyB;

    if (Math.abs(dy) >= Math.abs(dx) * 0.45) {
      y1 = dy > 0 ? (elA.bottom - canvasRect.top) : (elA.top - canvasRect.top);
      y2 = dy > 0 ? (elB.top - canvasRect.top) : (elB.bottom - canvasRect.top);
    } else {
      x1 = dx > 0 ? (elA.right - canvasRect.left) : (elA.left - canvasRect.left);
      x2 = dx > 0 ? (elB.left - canvasRect.left) : (elB.right - canvasRect.left);
    }

    var up = isLinkUp(lk);
    var strokeColor = up ? "#10b981" : "#f87171";

    var stpA = stpMap[lk.devA + "::" + lk.portA];
    var stpB = stpMap[lk.devB + "::" + lk.portB];
    if (up && ((stpA && stpA.indexOf("BLK") !== -1) || (stpB && stpB.indexOf("BLK") !== -1))) {
      strokeColor = "#f59e0b";
    }

    var line = document.createElementNS(ns, "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.setAttribute("stroke", strokeColor);
    line.setAttribute("stroke-width", "2.5");
    if (lk.cableType === "crossover") {
      line.setAttribute("stroke-dasharray", "8,5");
    }
    cableSvg.appendChild(line);

    var portNameA = devices[lk.devA].interfaces[lk.portA].short;
    var portNameB = devices[lk.devB].interfaces[lk.portB].short;

    var bxA = x1 + (x2 - x1) * 0.24;
    var byA = y1 + (y2 - y1) * 0.24;
    var bxB = x1 + (x2 - x1) * 0.76;
    var byB = y1 + (y2 - y1) * 0.76;

    drawPortBadge(cableSvg, ns, bxA, byA, portNameA, up);
    drawPortBadge(cableSvg, ns, bxB, byB, portNameB, up);

    if (up && stpA) {
      drawStpBadge(cableSvg, ns, bxA, byA + 15, stpA);
    }
    if (up && stpB) {
      drawStpBadge(cableSvg, ns, bxB, byB + 15, stpB);
    }
  }
  updateNodeHighlights();
}


function animatePacket(hopIds, success) {
  if (!cableSvg || !hopIds || hopIds.length < 2) return;
  var validHops = new Array();
  var hi;
  for (hi = 0; hi < hopIds.length; hi++) {
    if (document.getElementById("node-" + hopIds.at(hi))) {
      validHops.push(hopIds.at(hi));
    }
  }
  if (validHops.length < 2) return;

  var canvasRect = document.getElementById("canvas-area").getBoundingClientRect();
  var ns = "http://w3.org" + "/2000/svg";
  var dot = document.createElementNS(ns, "circle");
  dot.setAttribute("r", "7");
  dot.setAttribute("fill", success ? "#58a6ff" : "#f85149");
  dot.setAttribute("stroke", "#ffffff");
  dot.setAttribute("stroke-width", "2");
  cableSvg.appendChild(dot);

  var step = 0;
  var progress = 0;

  function tick() {
    if (step >= validHops.length - 1) {
      if (dot.parentNode) dot.parentNode.removeChild(dot);
      return;
    }
    var nA = document.getElementById("node-" + validHops.at(step));
    var nB = document.getElementById("node-" + validHops.at(step + 1));
    if (!nA || !nB) {
      if (dot.parentNode) dot.parentNode.removeChild(dot);
      return;
    }
    var elA = nA.getBoundingClientRect();
    var elB = nB.getBoundingClientRect();
    var x1 = elA.left - canvasRect.left + elA.width / 2;
    var y1 = elA.top - canvasRect.top + elA.height / 2;
    var x2 = elB.left - canvasRect.left + elB.width / 2;
    var y2 = elB.top - canvasRect.top + elB.height / 2;

    dot.setAttribute("cx", x1 + (x2 - x1) * progress);
    dot.setAttribute("cy", y1 + (y2 - y1) * progress);

    progress += 0.06;
    if (progress >= 1) {
      progress = 0;
      step++;
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

window.addEventListener("resize", renderCables);

/* ================= TERMINAL & IOS CLI ENGINE ================= */

function switchDevice(devId) {
  if (!devices[devId]) return;
  activeDeviceId = devId;

  var allIds = Object.keys(devices);
  var i;
  for (i = 0; i < allIds.length; i++) {
    var id = allIds.at(i);
    var btnEl = document.getElementById("btn-" + id);
    if (btnEl) {
      btnEl.className = id === devId ? "device-btn active" : "device-btn";
    }
  }

  updateNodeHighlights();
  renderTerminal();
  updatePrompt();
  if (window.innerWidth > 900) { cliInput.focus(); }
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
  if (dev.type === "pc" || dev.type === "server") return dev.hostname + ">";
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
  if (dev.type === "pc" || dev.type === "server") label = dev.type === "server" ? "Server Command Prompt" : "PC Command Prompt";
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
        dot1q: null,
        ipv6: "",
        hsrp: {}
      };
    }
    return fullSub;
  }

  if (dev.type === "switch") {
    var poMatch = s.match(/^(?:port-channel|po)(\d+)$/);
    if (poMatch) {
      var poNum = parseInt(poMatch.at(1), 10);
      if (!isNaN(poNum) && poNum >= 1 && poNum <= 64) {
        var poKey = "Port-channel" + poNum;
        if (!dev.interfaces[poKey]) {
          dev.interfaces[poKey] = {
            short: "Po" + poNum,
            num: poNum,
            prefix: "Port-channel",
            mode: "dynamic auto",
            accessVlan: 1,
            nativeVlan: 1,
            allowedVlans: "1-4094",
            adminUp: true,
            isPortChannel: true
          };
        }
        if (!dev.portChannels) dev.portChannels = {};
        if (!dev.portChannels[String(poNum)]) {
          dev.portChannels[String(poNum)] = { id: poNum, protocol: "LACP", members: new Array() };
        }
        return poKey;
      }
      return null;
    }

    var vlanMatch = s.match(/^vlan(\d+)$/);
    if (vlanMatch) {
      var svNum = parseInt(vlanMatch.at(1), 10);
      if (!isNaN(svNum) && svNum >= 1 && svNum <= 4094) {
        var svKey = "Vlan" + svNum;
        if (!dev.svis) dev.svis = {};
        if (!dev.svis[String(svNum)]) {
          dev.svis[String(svNum)] = { id: svNum, ip: "unassigned", mask: "", adminUp: true };
        }
        if (!dev.interfaces[svKey]) {
          dev.interfaces[svKey] = {
            short: "Vl" + svNum,
            num: svNum,
            prefix: "Vlan",
            ip: dev.svis[String(svNum)].ip,
            mask: dev.svis[String(svNum)].mask,
            adminUp: dev.svis[String(svNum)].adminUp,
            isSvi: true
          };
        }
        return svKey;
      }
      return null;
    }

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
  var segments = rangeText.split(",");
  var list = new Array();
  var si;
  for (si = 0; si < segments.length; si++) {
    var clean = segments.at(si).toLowerCase().replace(/\s+/g, "");
    if (!clean) continue;
    var dashIdx = clean.indexOf("-");
    if (dashIdx === -1) {
      var single = normalizeInterface(dev, clean);
      if (!single) return null;
      if (list.indexOf(single) === -1) list.push(single);
      continue;
    }

    var leftPart = clean.substring(0, dashIdx);
    var endNumStr = clean.substring(dashIdx + 1);
    var endNum = parseInt(endNumStr, 10);
    if (isNaN(endNum)) return null;

    var startIface = normalizeInterface(dev, leftPart);
    if (!startIface) return null;

    var info = dev.interfaces[startIface];
    var startNum = info.num;
    if (endNum < startNum) return null;

    var i;
    for (i = startNum; i <= endNum; i++) {
      var candidate = info.prefix + i;
      if (!dev.interfaces[candidate]) return null;
      if (list.indexOf(candidate) === -1) list.push(candidate);
    }
  }
  return list.length > 0 ? list : null;
}

function isLacpPortBundled(swId, ifName) {
  var sw = devices[swId];
  if (!sw || sw.type !== "switch" || !sw.interfaces || !sw.interfaces[ifName]) return false;
  var itf = sw.interfaces[ifName];
  if (!itf.channelGroup || itf.channelMode !== "active") return false;
  var lkInfo = getLinkForPort(swId, ifName);
  if (!lkInfo || !isLinkUp(lkInfo.link)) return false;
  var peer = devices[lkInfo.peerDev];
  if (!peer || peer.type !== "switch" || !peer.interfaces || !peer.interfaces[lkInfo.peerPort]) return false;
  var peerIf = peer.interfaces[lkInfo.peerPort];
  return Boolean(peerIf.channelGroup && peerIf.channelMode === "active");
}

function getHsrpElection(groupNum, vip) {
  var candidates = new Array();
  var allIds = Object.keys(devices);
  var i;
  for (i = 0; i < allIds.length; i++) {
    var dId = allIds.at(i);
    var d = devices[dId];
    if (!d || d.type !== "router") continue;
    var ifKeys = Object.keys(d.interfaces || {});
    var j;
    for (j = 0; j < ifKeys.length; j++) {
      var ifn = ifKeys.at(j);
      var itf = d.interfaces[ifn];
      if (!itf || !itf.hsrp || !itf.hsrp[String(groupNum)]) continue;
      var h = itf.hsrp[String(groupNum)];
      if (vip && h.vip !== vip) continue;
      var up = Boolean(itf.adminUp && isInterfacePhysicallyUp(dId, ifn));
      if (up) {
        candidates.push({
          devId: dId,
          ifName: ifn,
          ip: itf.ip,
          vip: h.vip,
          priority: typeof h.priority === "number" ? h.priority : 100,
          preempt: Boolean(h.preempt)
        });
      }
    }
  }
  candidates.sort(function(a, b) {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return String(b.ip || "").localeCompare(String(a.ip || ""));
  });
  return {
    active: candidates.length > 0 ? candidates.at(0) : null,
    standby: candidates.length > 1 ? candidates.at(1) : null,
    all: candidates
  };
}

function stripIpv6Prefix(addr) {
  if (!addr) return "";
  var slash = addr.indexOf("/");
  return slash === -1 ? addr.trim() : addr.substring(0, slash).trim();
}

function getIpv6PrefixLen(addr) {
  if (!addr) return 128;
  var slash = addr.indexOf("/");
  if (slash === -1) return 128;
  var len = parseInt(addr.substring(slash + 1).trim(), 10);
  if (isNaN(len) || len < 0 || len > 128) return -1;
  return len;
}

function expandIpv6(raw) {
  var ip = stripIpv6Prefix(raw).toLowerCase();
  if (!ip || ip.indexOf(":") === -1) return null;
  var doubleCount = ip.split("::").length - 1;
  if (doubleCount > 1) return null;
  var groups = new Array();
  if (doubleCount === 1) {
    var halves = ip.split("::");
    var left = halves.at(0) ? halves.at(0).split(":") : new Array();
    var right = halves.at(1) ? halves.at(1).split(":") : new Array();
    var missing = 8 - left.length - right.length;
    if (missing < 0) return null;
    var i;
    for (i = 0; i < left.length; i++) groups.push(left.at(i));
    for (i = 0; i < missing; i++) groups.push("0");
    for (i = 0; i < right.length; i++) groups.push(right.at(i));
  } else {
    groups = ip.split(":");
  }
  if (groups.length !== 8) return null;
  var out = new Array();
  var g;
  for (g = 0; g < 8; g++) {
    var part = groups.at(g);
    if (!part || !/^[0-9a-f]{1,4}$/.test(part)) return null;
    while (part.length < 4) part = "0" + part;
    out.push(part);
  }
  return out.join(":");
}

function isValidIpv6(addr) {
  return expandIpv6(addr) !== null;
}

function isValidIpv6Prefix(prefix) {
  if (!prefix || prefix.indexOf("/") === -1) return false;
  var len = getIpv6PrefixLen(prefix);
  return len >= 0 && len <= 128 && isValidIpv6(prefix);
}

function ipv6Equals(a, b) {
  var ea = expandIpv6(a);
  var eb = expandIpv6(b);
  return Boolean(ea && eb && ea === eb);
}

function ipv6MatchesPrefix(ip, prefixCidr) {
  var eIp = expandIpv6(ip);
  var ePre = expandIpv6(prefixCidr);
  var len = getIpv6PrefixLen(prefixCidr);
  if (!eIp || !ePre || len < 0 || len > 128) return false;
  if (len === 0) return true;
  var ipGroups = eIp.split(":");
  var preGroups = ePre.split(":");
  var remaining = len;
  var gi;
  for (gi = 0; gi < 8 && remaining > 0; gi++) {
    var aVal = parseInt(ipGroups.at(gi), 16);
    var bVal = parseInt(preGroups.at(gi), 16);
    if (remaining >= 16) {
      if (aVal !== bVal) return false;
      remaining -= 16;
    } else {
      var shift = 16 - remaining;
      var mask = (0xffff << shift) & 0xffff;
      if ((aVal & mask) !== (bVal & mask)) return false;
      remaining = 0;
    }
  }
  return true;
}

function canReachIpv6(srcDevId, targetIpv6) {
  var srcDev = devices[srcDevId];
  if (!srcDev || !srcDev.interfaces || !srcDev.interfaces["FastEthernet0"]) return false;
  var srcNic = srcDev.interfaces["FastEthernet0"];
  if (!srcNic.ipv6 || !isValidIpv6(srcNic.ipv6) || !isValidIpv6(targetIpv6)) return false;
  if (ipv6Equals(srcNic.ipv6, targetIpv6)) return true;

  var srcLink = getLinkForPort(srcDevId, "FastEthernet0");
  if (!srcLink || !isLinkUp(srcLink.link)) return false;
  var r1 = devices[srcLink.peerDev];
  if (!r1 || r1.type !== "router") return false;
  var r1If = r1.interfaces[srcLink.peerPort];
  if (!r1If || !r1If.adminUp || !r1If.ipv6 || !isValidIpv6(r1If.ipv6)) return false;
  if (!srcNic.ipv6Gateway || !ipv6Equals(srcNic.ipv6Gateway, r1If.ipv6)) return false;
  if (ipv6Equals(r1If.ipv6, targetIpv6)) return true;
  if (!r1.ipv6Routing) return false;

  var allIds = Object.keys(devices);
  var i;
  for (i = 0; i < allIds.length; i++) {
    var dId = allIds.at(i);
    if (dId === srcDevId) continue;
    var dDev = devices[dId];
    if (!dDev || (dDev.type !== "pc" && dDev.type !== "server")) continue;
    var dNic = dDev.interfaces["FastEthernet0"];
    if (!dNic || !dNic.ipv6 || !ipv6Equals(dNic.ipv6, targetIpv6)) continue;
    var dLink = getLinkForPort(dId, "FastEthernet0");
    if (!dLink || !isLinkUp(dLink.link)) return false;
    var r2 = devices[dLink.peerDev];
    if (!r2 || r2.type !== "router") return false;
    var r2If = r2.interfaces[dLink.peerPort];
    if (!r2If || !r2If.adminUp || !r2If.ipv6 || !isValidIpv6(r2If.ipv6)) return false;
    if (!dNic.ipv6Gateway || !ipv6Equals(dNic.ipv6Gateway, r2If.ipv6)) return false;
    if (r2.id === r1.id) return true;
    if (!r2.ipv6Routing) return false;

    var wanFound = false;
    var wl;
    for (wl = 0; wl < links.length; wl++) {
      var wlk = links.at(wl);
      if (!isLinkUp(wlk)) continue;
      if ((wlk.devA === r1.id && wlk.devB === r2.id) || (wlk.devB === r1.id && wlk.devA === r2.id)) {
        var r1WanPort = wlk.devA === r1.id ? wlk.portA : wlk.portB;
        var r2WanPort = wlk.devA === r2.id ? wlk.portA : wlk.portB;
        var r1Wan = r1.interfaces[r1WanPort];
        var r2Wan = r2.interfaces[r2WanPort];
        if (!r1Wan || !r2Wan || !r1Wan.ipv6 || !r2Wan.ipv6) continue;
        var r1HasRoute = false;
        var r2HasRoute = false;
        var ri;
        if (r1.ipv6Routes) {
          for (ri = 0; ri < r1.ipv6Routes.length; ri++) {
            var rt1 = r1.ipv6Routes.at(ri);
            if (ipv6MatchesPrefix(targetIpv6, rt1.prefix) && ipv6Equals(rt1.nextHop, r2Wan.ipv6)) {
              r1HasRoute = true;
            }
          }
        }
        if (r2.ipv6Routes) {
          for (ri = 0; ri < r2.ipv6Routes.length; ri++) {
            var rt2 = r2.ipv6Routes.at(ri);
            if (ipv6MatchesPrefix(srcNic.ipv6, rt2.prefix) && ipv6Equals(rt2.nextHop, r1Wan.ipv6)) {
              r2HasRoute = true;
            }
          }
        }
        if (r1HasRoute && r2HasRoute) {
          wanFound = true;
          break;
        }
      }
    }
    return wanFound;
  }
  return false;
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
        var srcOk = ipMatchesWildcard(srcIp, rule.src, rule.srcWc);
    var dstOk = ipMatchesWildcard(dstIp, rule.dst, rule.dstWc);
    if (protoOk && srcOk && dstOk) {
      if (countHit) {
        rule.matches = (rule.matches || 0) + 5;
      }
      return rule.action === "permit";
    }
  }
  return false;
}
function isIpExcluded(r1, ipStr) {
  var targetNum = ipToInt(ipStr);
  var i;
  for (i = 0; i < r1.dhcp.excluded.length; i++) {
    var ex = r1.dhcp.excluded.at(i);
    var sNum = ipToInt(ex.start);
    var eNum = ipToInt(ex.end);
    if (targetNum >= sNum && targetNum <= eNum) return true;
  }
  return false;
}

function requestDhcpLease(pcDev) {
  var pcHop = getLinkForPort(pcDev.id, "FastEthernet0");
  if (!pcHop || pcHop.peerDev !== "SW1") return null;
  var swPort = pcHop.peerPort;
  var sw1 = devices["SW1"];
  var swIface = sw1.interfaces[swPort];
  if (!swIface || !swIface.adminUp) return null;
  var vlanId = swIface.accessVlan || 1;
  var r1 = devices["R1"];
  var rKeys = Object.keys(r1.interfaces);
  var gwItf = null;
  var i;
  for (i = 0; i < rKeys.length; i++) {
    var rk = rKeys.at(i);
    var ritf = r1.interfaces[rk];
    if (!ritf.adminUp || ritf.ip === "unassigned") continue;
    if (ritf.isSub && ritf.dot1q === vlanId) {
      var parentName = rk.split(".").at(0);
      if (isInterfacePhysicallyUp("R1", parentName)) { gwItf = ritf; break; }
    } else if (!ritf.isSub && isInterfacePhysicallyUp("R1", rk)) {
      var rHop = getLinkForPort("R1", rk);
      if (rHop && rHop.peerDev === "SW1") {
        var rSwPort = rHop.peerPort;
        if (rSwPort && sw1.interfaces[rSwPort] && sw1.interfaces[rSwPort].accessVlan === vlanId) {
          gwItf = ritf;
          break;
        }
      }
    }
  }
  if (!gwItf) return null;
  var poolNames = Object.keys(r1.dhcp.pools);
  var matchedPool = null;
  for (i = 0; i < poolNames.length; i++) {
    var p = r1.dhcp.pools[poolNames.at(i)];
    if (p.network && p.mask && sameSubnet(gwItf.ip, p.network, p.mask)) {
      matchedPool = p;
      break;
    }
  }
  if (!matchedPool) return null;
  var baseInt = (ipToInt(matchedPool.network) & ipToInt(matchedPool.mask)) >>> 0;
  var hostOffset;
  for (hostOffset = 1; hostOffset <= 250; hostOffset++) {
    var candIp = intToIp((baseInt + hostOffset) >>> 0);
    if (candIp === gwItf.ip) continue;
    if (isIpExcluded(r1, candIp)) continue;
    var taken = false;
    var j;
    for (j = 0; j < r1.dhcp.bindings.length; j++) {
      var b = r1.dhcp.bindings.at(j);
      if (b.ip === candIp && b.client !== pcDev.id) { taken = true; break; }
    }
    if (!taken) {
      var k;
      var updated = false;
      for (k = 0; k < r1.dhcp.bindings.length; k++) {
        if (r1.dhcp.bindings.at(k).client === pcDev.id) {
          r1.dhcp.bindings.at(k).ip = candIp;
          updated = true;
        }
      }
      if (!updated) {
        r1.dhcp.bindings.push({ ip: candIp, client: pcDev.id, mac: pcDev.id === "PC1" ? "0050.5600.0001" : "0050.5600.0002" });
      }
      return {
        ip: candIp,
        mask: matchedPool.mask,
        gateway: matchedPool.defaultRouter || gwItf.ip,
        dns: matchedPool.dnsServer || ""
      };
    }
  }
  return null;
}

function processPCCommand(dev, trimmed) {
  var lower = trimmed.toLowerCase();
  var nic = dev.interfaces["FastEthernet0"];

  if (lower === "help" || lower === "?") {
    printLine("PC Commands:");
    printLine("  ipconfig                            Display current IPv4/IPv6 configuration");
    printLine("  ipconfig <ip> <mask> <gateway>      Configure static IPv4 settings");
    printLine("  ipconfig /ipv6 <ip/prefix> <gw>     Configure static IPv6 settings");
    printLine("  ipconfig /renew                     Request an IPv4 address from DHCP");
    printLine("  ipconfig /release                   Release current DHCP IPv4 lease");
    printLine("  ping <ip-or-ipv6>                   Send ICMP echo requests to a target");
    return;
  }

  if (lower === "ipconfig" || lower === "ipconfig /all" || lower === "ipv6config") {
    printLine("");
    printLine("FastEthernet0 Connection:");
    printLine("   IPv4 Address. . . . . . . . . . . : " + nic.ip);
    printLine("   Subnet Mask . . . . . . . . . . . : " + nic.mask);
    printLine("   Default Gateway . . . . . . . . . : " + nic.gateway);
    if (nic.ipv6) {
      printLine("   IPv6 Address. . . . . . . . . . . : " + nic.ipv6);
    }
    if (nic.ipv6Gateway) {
      printLine("   IPv6 Default Gateway. . . . . . . : " + nic.ipv6Gateway);
    }
    printLine("");
    return;
  }

  if (lower.indexOf("ipconfig /ipv6 ") === 0 || lower.indexOf("ipconfig ipv6 ") === 0 || lower.indexOf("ipv6config ") === 0) {
    var v6Parts = trimmed.split(/\s+/);
    var addrIdx = (lower.indexOf("ipv6config ") === 0) ? 1 : 2;
    if (v6Parts.length >= addrIdx + 2) {
      var v6Addr = v6Parts.at(addrIdx);
      var v6Gw = v6Parts.at(addrIdx + 1);
      if (isValidIpv6(v6Addr) && isValidIpv6(v6Gw)) {
        nic.ipv6 = v6Addr;
        nic.ipv6Gateway = v6Gw;
        printLine("IPv6 Address set to " + nic.ipv6 + " (GW: " + nic.ipv6Gateway + ")", "ok-msg");
        return;
      }
    }
    printLine("Usage: ipconfig /ipv6 <ipv6-address/prefix> <ipv6-gateway>", "err-msg");
    return;
  }

  if (lower === "ipconfig /release") {
    nic.ip = "0.0.0.0";
    nic.mask = "0.0.0.0";
    nic.gateway = "0.0.0.0";
    nic.dhcpObtained = false;
    var r1Rel = devices["R1"];
    if (r1Rel && r1Rel.dhcp) {
      var keep = new Array();
      var bi;
      for (bi = 0; bi < r1Rel.dhcp.bindings.length; bi++) {
        if (r1Rel.dhcp.bindings.at(bi).client !== dev.id) {
          keep.push(r1Rel.dhcp.bindings.at(bi));
        }
      }
      r1Rel.dhcp.bindings = keep;
    }
    printLine("IPv4 address released for FastEthernet0.", "sys-msg");
    return;
  }

  if (lower === "ipconfig /renew") {
    printLine("Discovering DHCP server on FastEthernet0...");
    var lease = requestDhcpLease(dev);
    if (lease) {
      nic.ip = lease.ip;
      nic.mask = lease.mask;
      nic.gateway = lease.gateway;
      nic.dhcpObtained = true;
      animatePacket(new Array(dev.id, "SW1", "R1", "SW1", dev.id), true);
      printLine("");
      printLine("DHCP Lease Obtained on FastEthernet0:", "ok-msg");
      printLine("   IPv4 Address. . . . . . . . . . . : " + nic.ip);
      printLine("   Subnet Mask . . . . . . . . . . . : " + nic.mask);
      printLine("   Default Gateway . . . . . . . . . : " + nic.gateway);
      if (lease.dns) {
        printLine("   DNS Server. . . . . . . . . . . . : " + lease.dns);
      }
      printLine("");
      return;
    }
    animatePacket(new Array(dev.id, "SW1"), false);
    printLine("An error occurred while renewing interface FastEthernet0 : unable to contact your DHCP server.", "err-msg");
    return;
  }

  if (lower.indexOf("ipconfig ") === 0) {
    var parts = trimmed.split(/\s+/);
    if (parts.length === 3 && parts.at(1).indexOf(":") !== -1) {
      if (isValidIpv6(parts.at(1)) && isValidIpv6(parts.at(2))) {
        nic.ipv6 = parts.at(1);
        nic.ipv6Gateway = parts.at(2);
        printLine("IPv6 Address set to " + nic.ipv6 + " (GW: " + nic.ipv6Gateway + ")", "ok-msg");
        return;
      }
      printLine("Invalid IPv6 address or gateway.", "err-msg");
      return;
    }
    if (parts.length === 4) {
      nic.ip = parts.at(1);
      nic.mask = parts.at(2);
      nic.gateway = parts.at(3);
      printLine("IPv4 Address set to " + nic.ip + " / " + nic.mask + " (GW: " + nic.gateway + ")", "ok-msg");
      return;
    }
    printLine("Usage: ipconfig <ip-address> <subnet-mask> <default-gateway>", "err-msg");
    return;
  }

  if (lower.indexOf("ping ") === 0) {
    var targetIp = trimmed.substring(5).trim();
    if (!targetIp) {
      printLine("Usage: ping <ip-address>", "err-msg");
      return;
    }
    printLine("");
    printLine("Pinging " + targetIp + " with 32 bytes of data:");

    if (targetIp.indexOf(":") !== -1) {
      var v6Reach = ipv6Equals(targetIp, "::1") || (nic.ipv6 && ipv6Equals(nic.ipv6, targetIp)) || canReachIpv6(dev.id, targetIp);
      if (v6Reach) {
        animatePacket(new Array(dev.id, "Branch-RTR", "Cloud-RTR", "Cloud-App-Srv", "Cloud-RTR", "Branch-RTR", dev.id), true);
        printLine("Reply from " + targetIp + ": time<1ms", "ok-msg");
        printLine("Reply from " + targetIp + ": time<1ms", "ok-msg");
        printLine("Reply from " + targetIp + ": time<1ms", "ok-msg");
        printLine("Reply from " + targetIp + ": time<1ms", "ok-msg");
        printLine("\nPing statistics for " + targetIp + ":\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)\n");
      } else {
        animatePacket(new Array(dev.id, "Branch-RTR"), false);
        printLine("Request timed out.", "err-msg");
        printLine("Request timed out.", "err-msg");
        printLine("Request timed out.", "err-msg");
        printLine("Request timed out.", "err-msg");
        printLine("\nPing statistics for " + targetIp + ":\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)\n");
      }
      return;
    }

    var reachObj = canReachTarget(dev.id, targetIp, true);
    var reachable = targetIp === "127.0.0.1" || (nic.ip !== "0.0.0.0" && targetIp === nic.ip) || reachObj === true || Boolean(reachObj && reachObj.ok);
    var otherPc = dev.id === "PC1" ? "PC2" : "PC1";
    var isGatewayPing = targetIp === nic.gateway && nic.gateway !== "0.0.0.0";
    var r1Dev = devices["R1"];
    var hasAclConfigured = Boolean(r1Dev && r1Dev.acls && Object.keys(r1Dev.acls).length > 0);
    if (reachable && targetIp !== "127.0.0.1" && targetIp !== nic.ip) {
      if (isGatewayPing) {
        animatePacket(new Array(dev.id, "SW1", "R1", "SW1", dev.id), true);
      } else {
        animatePacket(new Array(dev.id, "SW1", "R1", "SW1", otherPc, "SW1", "R1", "SW1", dev.id), true);
      }
    } else if (!reachable) {
      if (hasAclConfigured && nic.gateway !== "0.0.0.0") {
        animatePacket(new Array(dev.id, "SW1", "R1"), false);
      } else {
        animatePacket(new Array(dev.id, "SW1"), false);
      }
    }

    if (reachable) {
      printLine("Reply from " + targetIp + ": bytes=32 time<1ms TTL=128", "ok-msg");
      printLine("Reply from " + targetIp + ": bytes=32 time<1ms TTL=128", "ok-msg");
      printLine("Reply from " + targetIp + ": bytes=32 time<1ms TTL=128", "ok-msg");
      printLine("Reply from " + targetIp + ": bytes=32 time<1ms TTL=128", "ok-msg");
      printLine("\nPing statistics for " + targetIp + ":\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)\n");
    } else if (hasAclConfigured && nic.gateway !== "0.0.0.0") {
      printLine("Reply from " + nic.gateway + ": Destination host unreachable.", "err-msg");
      printLine("Reply from " + nic.gateway + ": Destination host unreachable.", "err-msg");
      printLine("Reply from " + nic.gateway + ": Destination host unreachable.", "err-msg");
      printLine("Reply from " + nic.gateway + ": Destination host unreachable.", "err-msg");
      printLine("\nPing statistics for " + targetIp + ":\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)\n");
    } else {
      printLine("Request timed out.", "err-msg");
      printLine("Request timed out.", "err-msg");
      printLine("Request timed out.", "err-msg");
      printLine("Request timed out.", "err-msg");
      printLine("\nPing statistics for " + targetIp + ":\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)\n");
    }

    return;
  }

  printLine("'" + trimmed + "' is not recognized. Type 'help' for commands.", "err-msg");
}

function executeShowCommand(dev, lower) {
  if (dev.type === "switch" && (lower === "sh etherchannel summary" || lower === "show etherchannel summary" || lower === "sh etherchannel sum" || lower === "show etherchannel sum")) {
    printLine("Flags:  D - down        P - bundled in port-channel");
    printLine("        I - stand-alone s - suspended");
    printLine("        H - Hot-standby (LACP only)");
    printLine("        R - Layer3      S - Layer2");
    printLine("        U - in use      f - failed to allocate aggregator");
    printLine("");
    printLine("Number of channel-groups in use: " + (dev.portChannels ? Object.keys(dev.portChannels).length : 0));
    printLine("Number of aggregators:           " + (dev.portChannels ? Object.keys(dev.portChannels).length : 0));
    printLine("");
    printLine("Group  Port-channel  Protocol    Ports");
    printLine("------+-------------+-----------+-----------------------------------------------");
    var poKeys = dev.portChannels ? Object.keys(dev.portChannels) : new Array();
    if (poKeys.length === 0) {
      printLine("(no port-channels configured)");
    } else {
      var pi;
      for (pi = 0; pi < poKeys.length; pi++) {
        var pk = poKeys.at(pi);
        var poObj = dev.portChannels[pk];
        var mbrStrings = new Array();
        var anyBundled = false;
        var mi;
        for (mi = 0; mi < poObj.members.length; mi++) {
          var mName = poObj.members.at(mi);
          var mIf = dev.interfaces[mName];
          var mBundled = isLacpPortBundled(activeDeviceId, mName);
          if (mBundled) anyBundled = true;
          var flag = !isInterfacePhysicallyUp(activeDeviceId, mName) ? "D" : (mBundled ? "P" : "I");
          mbrStrings.push((mIf ? mIf.short : mName) + "(" + flag + ")");
        }
        var poStatus = anyBundled ? "SU" : "SD";
        printLine(
          padRight(pk, 7) +
          padRight("Po" + pk + "(" + poStatus + ")", 14) +
          padRight(poObj.protocol || "LACP", 12) +
          mbrStrings.join(" ")
        );
      }
    }
    printLine("");
    return true;
  }

  if (dev.type === "router" && (lower === "sh standby brief" || lower === "show standby brief" || lower === "sh standby br" || lower === "show standby br" || lower === "sh standby" || lower === "show standby")) {
    printLine("                     P indicates configured to preempt.");
    printLine("                     |");
    printLine("Interface   Grp  Pri P State   Active          Standby         Virtual IP");
    var hKeys = Object.keys(dev.interfaces || {});
    var foundHsrp = false;
    var hi;
    for (hi = 0; hi < hKeys.length; hi++) {
      var hIfName = hKeys.at(hi);
      var hIf = dev.interfaces[hIfName];
      if (!hIf || !hIf.hsrp) continue;
      var grpKeys = Object.keys(hIf.hsrp);
      var gi;
      for (gi = 0; gi < grpKeys.length; gi++) {
        var gId = grpKeys.at(gi);
        var gCfg = hIf.hsrp[gId];
        if (!gCfg || !gCfg.vip) continue;
        foundHsrp = true;
        var el = getHsrpElection(gId, gCfg.vip);
        var myUp = Boolean(hIf.adminUp && isInterfacePhysicallyUp(activeDeviceId, hIfName));
        var stateStr = "Init";
        var activeStr = "unknown";
        var standbyStr = "unknown";
        if (myUp) {
          if (el.active && el.active.devId === activeDeviceId && el.active.ifName === hIfName) {
            stateStr = "Active";
            activeStr = "local";
            standbyStr = el.standby ? el.standby.ip : "unknown";
          } else if (el.standby && el.standby.devId === activeDeviceId && el.standby.ifName === hIfName) {
            stateStr = "Standby";
            activeStr = el.active ? el.active.ip : "unknown";
            standbyStr = "local";
          } else {
            stateStr = "Listen";
            activeStr = el.active ? el.active.ip : "unknown";
            standbyStr = el.standby ? el.standby.ip : "unknown";
          }
        }
        var pVal = typeof gCfg.priority === "number" ? gCfg.priority : 100;
        var preemptFlag = gCfg.preempt ? "P" : " ";
        printLine(
          padRight(hIf.short, 12) +
          padRight(gId, 5) +
          padRight(String(pVal), 4) +
          padRight(preemptFlag, 2) +
          padRight(stateStr, 8) +
          padRight(activeStr, 16) +
          padRight(standbyStr, 16) +
          gCfg.vip
        );
      }
    }
    if (!foundHsrp) {
      printLine("(no HSRP standby groups configured)");
    }
    return true;
  }

  if (dev.type === "router" && (lower === "sh ipv6 int br" || lower === "show ipv6 interface brief" || lower === "show ipv6 int br")) {
    var v6Keys = Object.keys(dev.interfaces || {});
    var vi6;
    for (vi6 = 0; vi6 < v6Keys.length; vi6++) {
      var k6 = v6Keys.at(vi6);
      var it6 = dev.interfaces[k6];
      var phys6 = isInterfacePhysicallyUp(activeDeviceId, k6);
      var st6 = !it6.adminUp ? "administratively down" : "up";
      var pr6 = (it6.adminUp && phys6) ? "up" : "down";
      printLine(padRight(k6, 23) + " [" + st6 + "/" + pr6 + "]");
      if (it6.ipv6) {
        printLine("    FE80::1");
        printLine("    " + stripIpv6Prefix(it6.ipv6).toUpperCase());
      } else {
        printLine("    unassigned");
      }
    }
    return true;
  }

  if (dev.type === "router" && (lower === "sh ipv6 route" || lower === "show ipv6 route")) {
    printLine("IPv6 Routing Table - default");
    printLine("Codes: C - Connected, L - Local, S - Static");
    var rk6 = Object.keys(dev.interfaces || {});
    var ri6;
    for (ri6 = 0; ri6 < rk6.length; ri6++) {
      var rn6 = rk6.at(ri6);
      var rtIf6 = dev.interfaces[rn6];
      if (rtIf6.adminUp && rtIf6.ipv6 && isInterfacePhysicallyUp(activeDeviceId, rn6)) {
        printLine("C   " + rtIf6.ipv6.toUpperCase() + " [0/0]");
        printLine("     via " + rn6 + ", directly connected");
        printLine("L   " + stripIpv6Prefix(rtIf6.ipv6).toUpperCase() + "/128 [0/0]");
        printLine("     via " + rn6 + ", receive");
      }
    }
    if (dev.ipv6Routes && dev.ipv6Routes.length > 0) {
      var si6;
      for (si6 = 0; si6 < dev.ipv6Routes.length; si6++) {
        var sRt6 = dev.ipv6Routes.at(si6);
        printLine("S   " + sRt6.prefix.toUpperCase() + " [1/0]");
        printLine("     via " + sRt6.nextHop.toUpperCase());
      }
    }
    printLine("");
    return true;
  }

    if ((dev.type === "router" || dev.type === "switch") && (lower === "sh cdp nei" || lower === "sh cdp neighbors" || lower === "show cdp neighbors")) {
    printLine("Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge");
    printLine("                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone");
    printLine("");
    printLine("Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID");
    var foundCdp = false;
    var ci;
    for (ci = 0; ci < links.length; ci++) {
      var lk = links.at(ci);
      if (!lk.validCable) continue;
      var localPort = "";
      var peerId = "";
      var peerPort = "";
      if (lk.devA === activeDeviceId) {
        localPort = lk.portA;
        peerId = lk.devB;
        peerPort = lk.portB;
      } else if (lk.devB === activeDeviceId) {
        localPort = lk.portB;
        peerId = lk.devA;
        peerPort = lk.portA;
      }
      if (peerId && devices[peerId]) {
        var peerDev = devices[peerId];
        if (peerDev.type === "router" || peerDev.type === "switch") {
          var localUp = isInterfacePhysicallyUp(activeDeviceId, localPort);
          var peerUp = isInterfacePhysicallyUp(peerId, peerPort);
          if (localUp && peerUp) {
            foundCdp = true;
            var pName = peerDev.hostname || peerId;
            while (pName.length < 17) { pName += " "; }
                     var lPort = localPort.replace("GigabitEthernet", "Gig ").replace("FastEthernet", "Fas ");
         while (lPort.length < 18) { lPort += " "; }
            var cap = peerDev.type === "router" ? "R S I       " : "S I         ";
            var plat = peerDev.type === "router" ? "C2900     " : "WS-C2960  ";
            printLine(pName + lPort + "155        " + cap + plat + peerPort);
          }
        }
      }
    }
    if (!foundCdp) {
      printLine("(no active CDP neighbors discovered)");
    }
    return true;
  }
  if (dev.type === "switch" && (lower === "sh spanning-tree" || lower === "show spanning-tree")) {
    var allDevKeys = Object.keys(devices);
    var switchIds = new Array();
    var si;
    for (si = 0; si < allDevKeys.length; si++) {
      var kId = allDevKeys.at(si);
      if (devices[kId] && devices[kId].type === "switch") {
        switchIds.push(kId);
      }
    }
    var vlanKeys = Object.keys(dev.vlans || {});
    if (vlanKeys.length === 0) vlanKeys.push("1");
    var vi;
    for (vi = 0; vi < vlanKeys.length; vi++) {
      var vId = String(vlanKeys.at(vi));
      if (vId === "1002" || vId === "1003" || vId === "1004" || vId === "1005") continue;
      var vPad = vId;
      while (vPad.length < 4) { vPad = "0" + vPad; }

      var rootId = switchIds.at(0) || activeDeviceId;
      var bestScore = 999999999;
      var bestPrio = 32768;
      var bestIdx = 0;
      for (si = 0; si < switchIds.length; si++) {
        var swCandidate = devices[switchIds.at(si)];
        var baseP = (swCandidate.stpPriority && typeof swCandidate.stpPriority[vId] === "number") ? swCandidate.stpPriority[vId] : 32768;
        var score = (baseP + Number(vId)) * 100 + si;
        if (score < bestScore) {
          bestScore = score;
          rootId = switchIds.at(si);
          bestPrio = baseP + Number(vId);
          bestIdx = si;
        }
      }

      var myIdx = switchIds.indexOf(activeDeviceId);
      if (myIdx < 0) myIdx = 0;
      var myBasePrio = (dev.stpPriority && typeof dev.stpPriority[vId] === "number") ? dev.stpPriority[vId] : 32768;
      var myBridgePrio = myBasePrio + Number(vId);
      var isRoot = (rootId === activeDeviceId);

      printLine("VLAN" + vPad);
      printLine("  Spanning tree enabled protocol ieee");
      printLine("  Root ID    Priority    " + bestPrio);
      printLine("             Address     001A.2B3C.000" + (bestIdx + 1));
      if (isRoot) {
        printLine("             This bridge is the root");
      } else {
        printLine("             Cost        4");
        printLine("             Port        25 (GigabitEthernet0/1)");
      }
      printLine("             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec");
      printLine("");
      printLine("  Bridge ID  Priority    " + myBridgePrio + "  (priority " + myBasePrio + " sys-id-ext " + vId + ")");
      printLine("             Address     001A.2B3C.000" + (myIdx + 1));
      printLine("             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec");
      printLine("");
      printLine("Interface           Role Sts Cost      Prio.Nbr Type");
      printLine("------------------- ---- --- --------- -------- --------------------------------");

      var ifKeys = Object.keys(dev.interfaces || {});
      var ii;
      var rootPortPicked = false;
      for (ii = 0; ii < ifKeys.length; ii++) {
        var ifName = ifKeys.at(ii);
        var ifObj = dev.interfaces[ifName];
        if (!isInterfacePhysicallyUp(activeDeviceId, ifName)) continue;
        var inThisVlan = (ifObj.mode === "trunk") || (String(ifObj.accessVlan || "1") === vId);
        if (!inThisVlan) continue;

        var peerDevId = "";
        var li;
        for (li = 0; li < links.length; li++) {
          var lObj = links.at(li);
                 if (!lObj.validCable) continue;
          if (lObj.devA === activeDeviceId && lObj.portA === ifName) peerDevId = lObj.devB;
          if (lObj.devB === activeDeviceId && lObj.portB === ifName) peerDevId = lObj.devA;
        }

        var roleSts = "Desg FWD ";
        if (!isRoot && peerDevId && devices[peerDevId] && devices[peerDevId].type === "switch") {
          if (peerDevId === rootId && !rootPortPicked) {
            roleSts = "Root FWD ";
            rootPortPicked = true;
          } else {
            var peerIdx = switchIds.indexOf(peerDevId);
            var peerDev = devices[peerDevId];
            var peerBaseP = (peerDev.stpPriority && typeof peerDev.stpPriority[vId] === "number") ? peerDev.stpPriority[vId] : 32768;
            var peerScore = (peerBaseP + Number(vId)) * 100 + peerIdx;
            var myScore = myBridgePrio * 100 + myIdx;
            if (peerScore < myScore) {
              roleSts = "Altn BLK ";
            }
          }
        }

        var pCol = ifName;
        while (pCol.length < 20) { pCol += " "; }
        var cost = ifName.indexOf("Gi") === 0 ? "4        " : "19       ";
        printLine(pCol + roleSts + cost + "128." + (ii + 1) + "    P2p");
      }
      printLine("");
    }
    return true;
  }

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
    if (dev.type === "switch" && (lower === "sh port-security" || lower === "show port-security")) {
    printLine("Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action");
    printLine("                (Count)       (Count)          (Count)");
    printLine("---------------------------------------------------------------------------");
    var psKeys = Object.keys(dev.interfaces);
    var psi;
    for (psi = 0; psi < psKeys.length; psi++) {
      var psKey = psKeys.at(psi);
      var psItf = dev.interfaces[psKey];
      if (psItf.portSecurity && psItf.portSecurity.enabled) {
        var curCnt = psItf.portSecurity.stickyMacs ? psItf.portSecurity.stickyMacs.length : 0;
        var actStr = psItf.portSecurity.violation.charAt(0).toUpperCase() + psItf.portSecurity.violation.slice(1);
        printLine(psItf.short + "          " + psItf.portSecurity.maxMac + "              " + curCnt + "            0                  " + actStr);
      }
    }
    printLine("---------------------------------------------------------------------------");
    return true;
  }
  if (dev.type === "switch" && (lower.indexOf("sh port-security int ") === 0 || lower.indexOf("show port-security interface ") === 0)) {
    var rawPsIf = lower.replace(/^sh(ow)?\s+port-security\s+int(erface)?\s+/, "").trim();
    var normPsIf = normalizeInterface(dev, rawPsIf);
    var targetPs = normPsIf ? dev.interfaces[normPsIf] : null;
    if (!targetPs) {
      printLine("% Invalid interface.", "err-msg");
      return true;
    }
    var psObj = targetPs.portSecurity || { enabled: false, maxMac: 1, sticky: false, violation: "shutdown", stickyMacs: new Array() };
    printLine("Port Security              : " + (psObj.enabled ? "Enabled" : "Disabled"));
    printLine("Port Status                : " + (psObj.enabled ? "Secure-up" : "Secure-down"));
    printLine("Violation Mode             : " + psObj.violation.charAt(0).toUpperCase() + psObj.violation.slice(1));
    printLine("Maximum MAC Addresses      : " + psObj.maxMac);
    printLine("Total MAC Addresses        : " + (psObj.stickyMacs ? psObj.stickyMacs.length : 0));
    printLine("Sticky MAC Addresses       : " + (psObj.sticky ? psObj.stickyMacs.length : 0));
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
    if (dev.type === "router" && dev.ipv6Routing) {
      printLine("ipv6 unicast-routing");
      printLine("!");
    }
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


        if (dev.type === "switch") {
      var vKeys = Object.keys(dev.vlans).sort(function(a, b) {
        return parseInt(a, 10) - parseInt(b, 10);
      });
      var vIdx;
      for (vIdx = 0; vIdx < vKeys.length; vIdx++) {
        var vk = vKeys.at(vIdx);
        var vo = dev.vlans[vk];
        if (!vo.protected) {
          printLine("vlan " + vo.id);
          printLine(" name " + vo.name);
          printLine("!");
        }
      }
    }

    var keys = Object.keys(dev.interfaces);
    var i;
    for (i = 0; i < keys.length; i++) {
      var k = keys.at(i);
      var itf = dev.interfaces[k];
      printLine("interface " + k);
      if (dev.type === "router") {
        if (itf.isSub && itf.dot1q !== null) {
          printLine(" encapsulation dot1Q " + itf.dot1q);
        }
        if (itf.ip !== "unassigned") {
          printLine(" ip address " + itf.ip + " " + itf.mask);
        } else {
          printLine(" no ip address");
        }
        if (itf.ipv6) {
          printLine(" ipv6 address " + itf.ipv6);
        }
        if (itf.hsrp) {
          var hgKeys = Object.keys(itf.hsrp);
          var hgi;
          for (hgi = 0; hgi < hgKeys.length; hgi++) {
            var hgId = hgKeys.at(hgi);
            var hgObj = itf.hsrp[hgId];
            if (hgObj && hgObj.vip) printLine(" standby " + hgId + " ip " + hgObj.vip);
            if (hgObj && typeof hgObj.priority === "number" && hgObj.priority !== 100) {
              printLine(" standby " + hgId + " priority " + hgObj.priority);
            }
            if (hgObj && hgObj.preempt) printLine(" standby " + hgId + " preempt");
          }
        }
        if (itf.helperAddress) {
          printLine(" ip helper-address " + itf.helperAddress);
        }
        if (itf.aclIn) {
          printLine(" ip access-group " + itf.aclIn + " in");
        }
        if (itf.aclOut) {
          printLine(" ip access-group " + itf.aclOut + " out");
        }
        if (itf.natDir === "inside") {
          printLine(" ip nat inside");
        }
        if (itf.natDir === "outside") {
          printLine(" ip nat outside");
        }
        if (!itf.adminUp) {
          printLine(" shutdown");
        }
      } else {
        if (itf.isSvi) {
          if (itf.ip && itf.ip !== "unassigned") {
            printLine(" ip address " + itf.ip + " " + itf.mask);
          } else {
            printLine(" no ip address");
          }
        } else {
          if (itf.mode === "access") printLine(" switchport mode access");
          if (itf.mode === "trunk") printLine(" switchport mode trunk");
          if (itf.nativeVlan !== 1) printLine(" switchport trunk native vlan " + itf.nativeVlan);
          if (itf.allowedVlans !== "1-4094") printLine(" switchport trunk allowed vlan " + itf.allowedVlans);
          if (itf.accessVlan !== 1) printLine(" switchport access vlan " + itf.accessVlan);
          if (itf.channelGroup) {
            printLine(" channel-group " + itf.channelGroup + " mode " + (itf.channelMode || "active"));
          }
          if (itf.portSecurity && itf.portSecurity.enabled) {
            printLine(" switchport port-security");
            if (itf.portSecurity.maxMac !== 1) printLine(" switchport port-security maximum " + itf.portSecurity.maxMac);
            if (itf.portSecurity.violation !== "shutdown") printLine(" switchport port-security violation " + itf.portSecurity.violation);
            if (itf.portSecurity.sticky) {
              printLine(" switchport port-security mac-address sticky");
              var smi;
              for (smi = 0; smi < itf.portSecurity.stickyMacs.length; smi++) {
                printLine(" switchport port-security mac-address sticky " + itf.portSecurity.stickyMacs.at(smi));
              }
            }
          }
        }

        if (!itf.adminUp) printLine(" shutdown");
      }
      printLine("!");
    }
    if (dev.type === "router" && dev.ipv6Routes && dev.ipv6Routes.length > 0) {
      var r6i;
      for (r6i = 0; r6i < dev.ipv6Routes.length; r6i++) {
        var r6 = dev.ipv6Routes.at(r6i);
        printLine("ipv6 route " + r6.prefix + " " + r6.nextHop);
      }
      printLine("!");
    }
    if (dev.type === "router" && dev.acls) {
      var runAclKeys = Object.keys(dev.acls);
      var rai;
      for (rai = 0; rai < runAclKeys.length; rai++) {
        var rNum = runAclKeys.at(rai);
        var rList = dev.acls[rNum];
        var rli;
        for (rli = 0; rli < rList.length; rli++) {
          var rl = rList.at(rli);
          if (rl.type === "standard") {
            var sTxt = rl.src === "any" ? "any" : (rl.srcWc === "0.0.0.0" ? "host " + rl.src : rl.src + " " + rl.srcWc);
            printLine("access-list " + rNum + " " + rl.action + " " + sTxt);
          } else {
            var esTxt = rl.src === "any" ? "any" : (rl.srcWc === "0.0.0.0" ? "host " + rl.src : rl.src + " " + rl.srcWc);
            var edTxt = rl.dst === "any" ? "any" : (rl.dstWc === "0.0.0.0" ? "host " + rl.dst : rl.dst + " " + rl.dstWc);
            printLine("access-list " + rNum + " " + rl.action + " " + rl.proto + " " + esTxt + " " + edTxt);
          }
        }
        printLine("!");
      }
    }
    if (dev.type === "router" && dev.nat && dev.nat.rules && dev.nat.rules.length > 0) {
      var nri;
      for (nri = 0; nri < dev.nat.rules.length; nri++) {
        var nr = dev.nat.rules.at(nri);
        printLine("ip nat inside source list " + nr.acl + " interface " + nr.outIface + (nr.overload ? " overload" : ""));
      }
      printLine("!");
    }

    printLine("end");
    return true;
  }

  return false;
}

function processCommand(rawInput) {
  var dev = getDevice();
  var trimmed = rawInput.trim();
  printLine(getPromptString(dev) + " " + rawInput);
  if (trimmed === "") return;

  if (trimmed.toLowerCase() === "clear" || trimmed.toLowerCase() === "cls") {
    dev.lines = new Array();
    renderTerminal();
    return;
  }

  dev.history.push(trimmed);
  dev.historyIndex = dev.history.length;

  if (dev.type === "pc" || dev.type === "server") {
    processPCCommand(dev, trimmed);
    return;
  }

  var lower = trimmed.toLowerCase();

  if (dev.mode.indexOf("config") === 0 && lower.indexOf("do ") === 0) {
    var subCmd = trimmed.substring(3).trim();
    var subLower = subCmd.toLowerCase();
    if (executeShowCommand(dev, subLower)) return;
    if (subLower === "wr" || subLower === "write" || subLower === "copy run start" || subLower === "copy running-config startup-config") {
      printLine("Building configuration...\n[OK]");
      return;
    }
    printLine("% Invalid input detected at '^' marker.", "err-msg");
    printLine("Tip: Type '?' to see valid commands in your current mode, or press Tab to auto-complete.", "sys-msg");
    return;
  }

  if (dev.mode === "user") {
    if (lower === "en" || lower === "enable") {
      dev.mode = "priv";
      updatePrompt();
      return;
    }
    if (trimmed === "?") {
      printLine("  enable   Turn on privileged commands");
      return;
    }
    printLine("% Invalid input detected at '^' marker.", "err-msg");
    printLine("Tip: You are in User Mode (>). Type 'enable' first to unlock admin commands (#).", "sys-msg");
    return;
  }

  if (dev.mode === "priv") {
    if (trimmed === "?") {
      printLine("  configure terminal   Enter configuration mode");
      printLine("  disable              Turn off privileged commands");
      printLine("  ping <ip>            Send echo messages");
      printLine("  show running-config  Current operating configuration");
      printLine("  show ip route        IP routing table");
      printLine("  show ip ospf         OSPF information");
      printLine("  show ip protocols    IP routing protocol process parameters");
      printLine("  show ip dhcp binding DHCP address bindings");
      printLine("  show ip dhcp pool    DHCP pools information");
      printLine("  show access-lists    List IP access lists");
      printLine("  show ip nat translations  Active NAT translations");
      printLine("  show vlan brief      VTP VLAN status");
      return;
    }
    if (executeShowCommand(dev, lower)) return;
    if (lower === "disable") {
      dev.mode = "user";
      updatePrompt();
      return;
    }
    if (lower === "conf t" || lower === "configure terminal") {
      dev.mode = "config";
      updatePrompt();
      printLine("Enter configuration commands, one per line.  End with CNTL/Z.");
      return;
    }
    if (lower.indexOf("ping ") === 0) {
      var target = trimmed.substring(5).trim();
      if (!target) {
        printLine("% Incomplete command.", "err-msg");
        printLine("Tip: Type '?' to see valid commands in your current mode, or press Tab to auto-complete.", "sys-msg");
        return;
      }
      printLine("Type escape sequence to abort.");
      printLine("Sending 5, 100-byte ICMP Echos to " + target + ", timeout is 2 seconds:");
      var ok = false;
      if (target.indexOf(":") !== -1) {
        var rKeys6 = Object.keys(dev.interfaces || {});
        var ri6;
        for (ri6 = 0; ri6 < rKeys6.length; ri6++) {
          var rif6 = dev.interfaces[rKeys6.at(ri6)];
          if (rif6 && rif6.adminUp && rif6.ipv6 && ipv6Equals(rif6.ipv6, target)) ok = true;
        }
        if (!ok) {
          var aIds6 = Object.keys(devices);
          var ai6;
          for (ai6 = 0; ai6 < aIds6.length; ai6++) {
            var ad6 = devices[aIds6.at(ai6)];
            if (ad6 && ad6.type === "router" && ad6.id !== dev.id) {
              var rk6b = Object.keys(ad6.interfaces || {});
              var ri6b;
              for (ri6b = 0; ri6b < rk6b.length; ri6b++) {
                var rif6b = ad6.interfaces[rk6b.at(ri6b)];
                if (rif6b && rif6b.adminUp && rif6b.ipv6 && ipv6Equals(rif6b.ipv6, target)) ok = true;
              }
            }
          }
        }
        if (ok) {
          printLine("!!!!!", "ok-msg");
          printLine("Success rate is 100 percent (5/5), round-trip min/avg/max = 1/1/4 ms");
        } else {
          printLine(".....", "err-msg");
          printLine("Success rate is 0 percent (0/5)");
        }
        return;
      }
      ok = canRouterReachTarget(dev, target);
      var pc2Dev = devices["PC2"];
      var dstPc = (pc2Dev && pc2Dev.interfaces["FastEthernet0"].ip === target) ? "PC2" : "PC1";
      if (ok) {
        animatePacket(new Array("R1", "SW1", dstPc, "SW1", "R1"), true);
      } else {
        animatePacket(new Array("R1", "SW1"), false);
      }

      if (ok) {
        printLine("!!!!!", "ok-msg");
        printLine("Success rate is 100 percent (5/5), round-trip min/avg/max = 1/1/4 ms");
      } else {
        printLine(".....", "err-msg");
        printLine("Success rate is 0 percent (0/5)");
      }
      return;
    }
    if (lower.indexOf("interface") === 0 || lower.indexOf("int ") === 0 || lower.indexOf("vlan") === 0 || lower.indexOf("ip ") === 0 || lower.indexOf("router ") === 0) {
      printLine("% Invalid input detected at '^' marker.", "err-msg");
      printLine("Tip: Type 'configure terminal' (or 'conf t') first before changing settings.", "sys-msg");
      return;
    }
  }
  if (dev.mode === "config") {
    if (trimmed === "?") {
      printLine("  hostname <name>       Set system's network name");
      printLine("  access-list <1-199>   Add an access list entry");
      printLine("  interface <if>        Select an interface to configure");
      printLine("  ip dhcp excluded-address <ip> [end]  Prevent DHCP from assigning addresses");
      printLine("  ip dhcp pool <name>   Configure DHCP address pool");
      printLine("  ip nat inside source list <acl> interface <if> overload  Configure PAT overload");
      printLine("  ip route <net> <mask> <nh>  Establish static routes");
      printLine("  ipv6 unicast-routing  Enable IPv6 routing");
      printLine("  ipv6 route <prefix> <nh>    Establish IPv6 static routes");
      printLine("  router ospf <id>      Enable a routing process");
      printLine("  vlan <id>             VTP VLAN configuration");
      printLine("  exit                  Exit from configure mode");
      printLine("  end                   Exit from configure mode");
      return;
    }

    if (lower === "exit" || lower === "end") {
      dev.mode = "priv";
      updatePrompt();
      printLine("%SYS-5-CONFIG_I: Configured from console by console", "sys-msg");
      return;
    }
    if (dev.type === "router" && lower === "ipv6 unicast-routing") {
      dev.ipv6Routing = true;
      return;
    }
    if (dev.type === "router" && lower === "no ipv6 unicast-routing") {
      dev.ipv6Routing = false;
      return;
    }
    if (dev.type === "router" && lower.indexOf("ipv6 route ") === 0) {
      var v6rParts = trimmed.substring(11).trim().split(/\s+/);
      if (v6rParts.length === 2 && isValidIpv6Prefix(v6rParts.at(0)) && isValidIpv6(v6rParts.at(1))) {
        if (!dev.ipv6Routes) dev.ipv6Routes = new Array();
        var exists6 = false;
        var ri6c;
        for (ri6c = 0; ri6c < dev.ipv6Routes.length; ri6c++) {
          var er6 = dev.ipv6Routes.at(ri6c);
          if (er6.prefix.toLowerCase() === v6rParts.at(0).toLowerCase() && ipv6Equals(er6.nextHop, v6rParts.at(1))) {
            exists6 = true;
          }
        }
        if (!exists6) {
          dev.ipv6Routes.push({ prefix: v6rParts.at(0), nextHop: v6rParts.at(1) });
        }
        return;
      }
      printLine("% Invalid IPv6 static route. Use: ipv6 route <prefix/len> <next-hop>", "err-msg");
      return;
    }
    if (dev.type === "switch" && lower.indexOf("spanning-tree vlan ") === 0) {
      var stpParts = trimmed.split(/\s+/);
      var stpVlanArg = stpParts.at(2);
      var stpKey = stpParts.at(3) ? stpParts.at(3).toLowerCase() : "";
      var stpVal = Number(stpParts.at(4));
      if (stpKey !== "priority" || isNaN(stpVal) || stpVal < 0 || stpVal > 61440 || stpVal % 4096 !== 0) {
        printLine("% Bridge Priority must be in increments of 4096 between 0 and 61440.", "err-msg");
        return;
      }
      if (!dev.stpPriority) dev.stpPriority = {};
      var vlanList = stpVlanArg.split(",");
      for (var vi = 0; vi < vlanList.length; vi++) {
        var vNumStr = vlanList[vi].trim();
        if (vNumStr) {
          dev.stpPriority[vNumStr] = stpVal;
        }
      }
      renderCables();
      return;
    }

    if (lower.indexOf("hostname ") === 0) {
      var newHost = trimmed.substring(9).trim();
      if (newHost.length > 0 && newHost.indexOf(" ") === -1) {
        dev.hostname = newHost;
        updatePrompt();
        return;
      }
      printLine("% Invalid hostname.", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("router ospf ") === 0) {
      var pidStr = trimmed.substring(12).trim();
      var pid = parseInt(pidStr, 10);
      if (!isNaN(pid) && pid >= 1 && pid <= 65535 && String(pid) === pidStr) {
        dev.ospf.processId = pid;
        dev.mode = "config-router";
        updatePrompt();
        return;
      }
      printLine("% Invalid OSPF process ID.", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("ip dhcp excluded-address ") === 0) {
      var exParts = trimmed.substring(25).trim().split(/\s+/);
      var exStart = exParts.at(0);
      var exEnd = exParts.length > 1 ? exParts.at(1) : exStart;
      if (isValidIp(exStart) && isValidIp(exEnd)) {
        dev.dhcp.excluded.push({ start: exStart, end: exEnd });
        return;
      }
      printLine("% Invalid IP address.", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("ip dhcp pool ") === 0) {
      var poolName = trimmed.substring(13).trim();
      if (poolName.length > 0 && poolName.indexOf(" ") === -1) {
        if (!dev.dhcp.pools[poolName]) {
          dev.dhcp.pools[poolName] = { network: "", mask: "", defaultRouter: "", dnsServer: "" };
        }
        dev.dhcp.currentPool = poolName;
        dev.mode = "dhcp-config";
        updatePrompt();
        return;
      }
      printLine("% Incomplete or invalid pool name.", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("ip nat inside source list ") === 0) {
      if (!dev.nat) dev.nat = { insideIfaces: new Array(), outsideIfaces: new Array(), rules: new Array(), translations: new Array() };
      var natRest = trimmed.substring(26).trim();
      var natParts = natRest.split(/\s+/);
      var natAcl = natParts.length > 0 ? natParts.at(0) : "";
      var kwIf = natParts.length > 1 ? natParts.at(1).toLowerCase() : "";
      var rawOutIf = natParts.length > 2 ? natParts.at(2) : "";
      var kwOver = natParts.length > 3 ? natParts.at(3).toLowerCase() : "";
      var resolvedOutIf = normalizeInterface(dev, rawOutIf);
      if (!natAcl || kwIf !== "interface" || !resolvedOutIf || kwOver !== "overload") {
        printLine("% Invalid NAT command. Use: ip nat inside source list <acl> interface <if> overload", "err-msg");
        return;
      }
      dev.nat.rules.push({ acl: natAcl, outIface: resolvedOutIf, overload: true });
      return;
    }

    if (dev.type === "router" && lower.indexOf("no access-list ") === 0) {
      var delAclNum = trimmed.substring(15).trim();
      if (dev.acls && dev.acls[delAclNum]) {
        delete dev.acls[delAclNum];
      }
      return;
    }
    if (dev.type === "router" && lower.indexOf("access-list ") === 0) {
      if (!dev.acls) dev.acls = {};
      var aclParts = trimmed.substring(12).trim().split(/\s+/);
      var aclNum = parseInt(aclParts.at(0), 10);
      var action = aclParts.length > 1 ? aclParts.at(1).toLowerCase() : "";
      if (isNaN(aclNum) || aclNum < 1 || aclNum > 199 || (action !== "permit" && action !== "deny")) {
        printLine("% Invalid access-list syntax.", "err-msg");
        return;
      }
      var aclKey = String(aclNum);
      if (!dev.acls[aclKey]) dev.acls[aclKey] = new Array();
      if (aclNum >= 1 && aclNum <= 99) {
        var srcVal = aclParts.length > 2 ? aclParts.at(2).toLowerCase() : "";
        var srcWc = aclParts.length > 3 ? aclParts.at(3) : "0.0.0.0";
        if (srcVal === "host" && aclParts.length > 3) {
          srcVal = aclParts.at(3);
          srcWc = "0.0.0.0";
        } else if (srcVal === "any") {
          srcWc = "255.255.255.255";
        }
        if (srcVal !== "any" && !isValidIp(srcVal)) {
          printLine("% Invalid source address.", "err-msg");
          return;
        }
        dev.acls[aclKey].push({
          type: "standard",
          action: action,
          proto: "ip",
          src: srcVal,
          srcWc: srcWc,
          dst: "any",
          dstWc: "255.255.255.255",
          matches: 0
        });
        return;
      }
      if (aclNum >= 100 && aclNum <= 199) {
        var proto = aclParts.length > 2 ? aclParts.at(2).toLowerCase() : "";
        if (proto !== "ip" && proto !== "icmp" && proto !== "tcp" && proto !== "udp") {
          printLine("% Invalid protocol. Use ip, icmp, tcp, or udp.", "err-msg");
          return;
        }
        var idx = 3;
        var eSrc = aclParts.length > idx ? aclParts.at(idx).toLowerCase() : "";
        var eSrcWc = "0.0.0.0";
        if (eSrc === "any") {
          eSrcWc = "255.255.255.255";
          idx += 1;
        } else if (eSrc === "host" && aclParts.length > idx + 1) {
          eSrc = aclParts.at(idx + 1);
          idx += 2;
        } else {
          eSrcWc = aclParts.length > idx + 1 ? aclParts.at(idx + 1) : "0.0.0.0";
          idx += 2;
        }
        var eDst = aclParts.length > idx ? aclParts.at(idx).toLowerCase() : "";
        var eDstWc = "0.0.0.0";
        if (eDst === "any") {
          eDstWc = "255.255.255.255";
        } else if (eDst === "host" && aclParts.length > idx + 1) {
          eDst = aclParts.at(idx + 1);
        } else {
          eDstWc = aclParts.length > idx + 1 ? aclParts.at(idx + 1) : "0.0.0.0";
        }
        if ((eSrc !== "any" && !isValidIp(eSrc)) || (eDst !== "any" && !isValidIp(eDst))) {
          printLine("% Invalid extended ACL address.", "err-msg");
          return;
        }
        dev.acls[aclKey].push({
          type: "extended",
          action: action,
          proto: proto,
          src: eSrc,
          srcWc: eSrcWc,
          dst: eDst,
          dstWc: eDstWc,
          matches: 0
        });
        return;
      }
    }

    if (dev.type === "switch" && lower.indexOf("vlan ") === 0) {
      var vNumStr = trimmed.substring(5).trim();
      var vNum = parseInt(vNumStr, 10);
      if (!isNaN(vNum) && vNum >= 1 && vNum <= 4094 && String(vNum) === vNumStr) {
        if (vNum === 1 || (vNum >= 1002 && vNum <= 1005)) {
          printLine("% Default VLAN " + vNum + " may not be modified.", "err-msg");
          return;
        }
        if (!dev.vlans[vNumStr]) {
          dev.vlans[vNumStr] = { id: vNum, name: "VLAN" + padVlanId(vNum), status: "active", protected: false };
        }
        dev.currentVlan = vNumStr;
        dev.mode = "config-vlan";
        updatePrompt();
        return;
      }
      printLine("% Invalid VLAN ID.", "err-msg");
      return;
    }
    if (dev.type === "switch" && (lower.indexOf("int range ") === 0 || lower.indexOf("interface range ") === 0)) {
      var spaceIdx = trimmed.indexOf("range ");
      var rangeExpr = trimmed.substring(spaceIdx + 6).trim();
      var parsedList = parseInterfaceRange(dev, rangeExpr);
      if (parsedList && parsedList.length > 0) {
        dev.ifaceRange = parsedList;
        dev.currentIface = null;
        dev.mode = "config-if-range";
        updatePrompt();
        return;
      }
      printLine("% Invalid interface range detected.", "err-msg");
      return;
    }
    if (lower.indexOf("int ") === 0 || lower.indexOf("interface ") === 0) {
      var firstSpace = trimmed.indexOf(" ");
      var rawIf = trimmed.substring(firstSpace + 1).trim();
      var normIf = normalizeInterface(dev, rawIf);
      if (normIf) {
        dev.currentIface = normIf;
        dev.ifaceRange = new Array();
        dev.mode = dev.interfaces[normIf].isSub ? "config-subif" : "config-if";
        updatePrompt();
        return;
      }
      printLine("% Invalid interface type and number.", "err-msg");
      return;
    }
    printLine("% Invalid input detected at '^' marker.", "err-msg");
    printLine("Tip: Type '?' to see valid commands in your current mode, or press Tab to auto-complete.", "sys-msg");
    return;
  }

  if (dev.mode === "config-vlan") {
    if (lower === "exit") {
      dev.currentVlan = null;
      dev.mode = "config";
      updatePrompt();
      return;
    }
    if (lower === "end") {
      dev.currentVlan = null;
      dev.mode = "priv";
      updatePrompt();
      return;
    }
    if (lower.indexOf("vlan ") === 0 || lower.indexOf("int ") === 0 || lower.indexOf("interface ") === 0 || lower.indexOf("ip route ") === 0 || lower.indexOf("ipv6 route ") === 0 || lower.indexOf("router ospf ") === 0 || lower.indexOf("ip dhcp pool ") === 0 || lower.indexOf("access-list ") === 0 || lower.indexOf("ip nat inside source ") === 0 || lower.indexOf("line vty ") === 0 || lower.indexOf("ntp server ") === 0 || lower.indexOf("logging host ") === 0) {
      dev.currentVlan = null;
      dev.mode = "config";
      updatePrompt();
      processCommand(trimmed);
      return;
    }

    if (lower.indexOf("name ") === 0) {
      var vName = trimmed.substring(5).trim();
      if (vName.length > 0 && vName.indexOf(" ") === -1) {
        dev.vlans[dev.currentVlan].name = vName;
        return;
      }
      printLine("% Invalid VLAN name.", "err-msg");
      return;
    }
    if (dev.type === "switch" && lower.indexOf("vlan ") === 0) {
      var cvNumStr = trimmed.substring(5).trim();
      var cvNum = parseInt(cvNumStr, 10);
      if (!isNaN(cvNum) && cvNum >= 1 && cvNum <= 4094 && String(cvNum) === cvNumStr) {
        if (cvNum === 1 || (cvNum >= 1002 && cvNum <= 1005)) {
          printLine("% Default VLAN " + cvNum + " may not be modified.", "err-msg");
          return;
        }
        if (!dev.vlans[cvNumStr]) {
          dev.vlans[cvNumStr] = { id: cvNum, name: "VLAN" + padVlanId(cvNum), status: "active", protected: false };
        }
        dev.currentVlan = cvNumStr;
        dev.mode = "config-vlan";
        updatePrompt();
        return;
      }
      printLine("% Invalid VLAN ID.", "err-msg");
      return;
    }
    printLine("% Invalid input detected at '^' marker.", "err-msg");
    return;
  }

  if (dev.mode === "dhcp-config") {
    if (lower === "exit") {
      dev.dhcp.currentPool = null;
      dev.mode = "config";
      updatePrompt();
      return;
    }
    if (lower === "end") {
      dev.dhcp.currentPool = null;
      dev.mode = "priv";
      updatePrompt();
      printLine("%SYS-5-CONFIG_I: Configured from console by console", "sys-msg");
      return;
    }
    if (lower.indexOf("ip dhcp pool ") === 0 || lower.indexOf("int ") === 0 || lower.indexOf("interface ") === 0 || lower.indexOf("vlan ") === 0 || lower.indexOf("ip route ") === 0 || lower.indexOf("ipv6 route ") === 0 || lower.indexOf("router ospf ") === 0 || lower.indexOf("access-list ") === 0 || lower.indexOf("ip nat inside source ") === 0 || lower.indexOf("line vty ") === 0 || lower.indexOf("ntp server ") === 0 || lower.indexOf("logging host ") === 0) {
      dev.dhcp.currentPool = null;
      dev.mode = "config";
      updatePrompt();
      processCommand(trimmed);
      return;
    }
    var pool = dev.dhcp.pools[dev.dhcp.currentPool];
    if (trimmed === "?") {
      printLine("  network <net> <mask>    Network number and mask");
      printLine("  default-router <ip>     Default routers");
      printLine("  dns-server <ip>         DNS servers");
      printLine("  exit                    Exit from DHCP pool configuration mode");
      printLine("  end                     Exit from configure mode");
      return;
    }
    if (lower.indexOf("network ") === 0) {
      var nParts = trimmed.substring(8).trim().split(/\s+/);
      if (nParts.length === 2 && isValidIp(nParts.at(0)) && isValidMask(nParts.at(1))) {
        pool.network = nParts.at(0);
        pool.mask = nParts.at(1);
        return;
      }
      printLine("% Invalid network or subnet mask.", "err-msg");
      return;
    }
    if (lower.indexOf("default-router ") === 0) {
      var gwIp = trimmed.substring(15).trim();
      if (isValidIp(gwIp)) {
        pool.defaultRouter = gwIp;
        return;
      }
      printLine("% Invalid IP address.", "err-msg");
      return;
    }
    if (lower.indexOf("dns-server ") === 0) {
      var dnsIp = trimmed.substring(11).trim();
      if (isValidIp(dnsIp)) {
        pool.dnsServer = dnsIp;
        return;
      }
      printLine("% Invalid IP address.", "err-msg");
      return;
    }
    printLine("% Invalid input detected at '^' marker.", "err-msg");
    return;
  }

  if (dev.mode === "config-router") {
    if (lower === "exit") {
      dev.mode = "config";
      updatePrompt();
      return;
    }
    if (lower === "end") {
      dev.mode = "priv";
      updatePrompt();
      printLine("%SYS-5-CONFIG_I: Configured from console by console", "sys-msg");
      return;
    }
    if (trimmed === "?") {
      printLine("  router-id   Router ID for this OSPF process");
      printLine("  network     Enable routing on an IP network");
      printLine("  exit        Exit from router configuration mode");
      printLine("  end         Exit from configure mode");
      return;
    }

    if (lower.indexOf("router-id ") === 0) {
      var rid = trimmed.substring(10).trim();
      if (isValidIp(rid)) {
        dev.ospf.routerId = rid;
        return;
      }
      printLine("% Invalid router-id IPv4 address.", "err-msg");
      return;
    }
    if (lower.indexOf("network ") === 0) {
      var nParts = trimmed.split(/\s+/);
      if (nParts.length === 5 && nParts.at(3).toLowerCase() === "area" && isValidIp(nParts.at(1)) && isValidIp(nParts.at(2))) {
        dev.ospf.networks.push({ net: nParts.at(1), wildcard: nParts.at(2), area: nParts.at(4) });
        return;
      }
      printLine("% Incomplete or invalid network command. Use: network <ip> <wildcard> area <id>", "err-msg");
      return;
    }
    if (lower.indexOf("passive-interface ") === 0) {
      var pRaw = trimmed.substring(18).trim();
      var pNorm = normalizeInterface(dev, pRaw);
      if (pNorm) {
        if (dev.ospf.passiveIfaces.indexOf(pNorm) === -1) {
          dev.ospf.passiveIfaces.push(pNorm);
        }
        return;
      }
      printLine("% Invalid interface.", "err-msg");
      return;
    }
    printLine("% Invalid input detected at '^' marker.", "err-msg");
    return;
  }

  if (dev.mode === "config-if" || dev.mode === "config-subif" || dev.mode === "config-if-range" || dev.mode === "config-router" || dev.mode === "config-line") {
    if (lower.indexOf("router ospf ") === 0 || lower.indexOf("ip dhcp pool ") === 0 || lower.indexOf("vlan ") === 0 || lower.indexOf("access-list ") === 0 || lower.indexOf("ip route ") === 0 || lower.indexOf("ipv6 route ") === 0 || lower.indexOf("ip nat inside source ") === 0 || lower.indexOf("ipv6 unicast-routing") === 0 || lower.indexOf("line vty ") === 0 || lower.indexOf("ntp server ") === 0 || lower.indexOf("logging host ") === 0 || lower.indexOf("ip domain-name ") === 0 || lower.indexOf("crypto key generate ") === 0 || lower.indexOf("username ") === 0) {
      dev.currentIface = null;
      dev.ifaceRange = new Array();
      dev.mode = "config";
      updatePrompt();
      processCommand(trimmed);
      return;
    }

    var targetList = dev.mode === "config-if-range" ? dev.ifaceRange : new Array(dev.currentIface);

    if (lower === "exit") {
      dev.currentIface = null;
      dev.ifaceRange = new Array();
      dev.mode = "config";
      updatePrompt();
      return;
    }
    if (lower === "end") {
      dev.currentIface = null;
      dev.ifaceRange = new Array();
      dev.mode = "priv";
      updatePrompt();
      return;
    }
    if (lower.indexOf("int ") === 0 || lower.indexOf("interface ") === 0) {
      var fSpace = trimmed.indexOf(" ");
      var rIf = trimmed.substring(fSpace + 1).trim();
      var nIf = normalizeInterface(dev, rIf);
      if (nIf) {
        dev.currentIface = nIf;
        dev.ifaceRange = new Array();
        dev.mode = dev.interfaces[nIf].isSub ? "config-subif" : "config-if";
        updatePrompt();
        return;
      }
      printLine("% Invalid interface.", "err-msg");
      return;
    }
    if (lower === "no shut" || lower === "no shutdown") {
      var i;
      for (i = 0; i < targetList.length; i++) {
        var ifName = targetList.at(i);
        var ifObj = dev.interfaces[ifName];
        if (!ifObj.adminUp) {
          ifObj.adminUp = true;
          printLine("%LINK-3-UPDOWN: Interface " + ifName + ", changed state to up", "sys-msg");
          printLine("%LINEPROTO-5-UPDOWN: Line protocol on Interface " + ifName + ", changed state to up", "sys-msg");
        }
        if (dev.type === "router" && !ifObj.isSub) {
          var allK = Object.keys(dev.interfaces);
          var j;
          for (j = 0; j < allK.length; j++) {
            var subK = allK.at(j);
            if (dev.interfaces[subK].parent === ifName) {
              dev.interfaces[subK].adminUp = true;
            }
          }
        }
      }
      renderCables();
      return;
    }

    if (lower === "shut" || lower === "shutdown") {
      var i;
      for (i = 0; i < targetList.length; i++) {
        var ifName = targetList.at(i);
        var ifObj = dev.interfaces[ifName];
        if (ifObj.adminUp) {
          ifObj.adminUp = false;
          printLine("%LINK-5-CHANGED: Interface " + ifName + ", changed state to administratively down", "sys-msg");
          printLine("%LINEPROTO-5-UPDOWN: Line protocol on Interface " + ifName + ", changed state to down", "sys-msg");
        }
      }
      renderCables();
      return;
    }
    if (dev.type === "router" && (lower.indexOf("encap dot1q ") === 0 || lower.indexOf("encapsulation dot1q ") === 0)) {
      if (!dev.interfaces[dev.currentIface].isSub) {
        printLine("% Command only valid on subinterfaces.", "err-msg");
        return;
      }
      var tokens = trimmed.split(/\s+/);
      var qId = parseInt(tokens.at(tokens.length - 1), 10);
      if (!isNaN(qId) && qId >= 1 && qId <= 4094) {
        dev.interfaces[dev.currentIface].dot1q = qId;
        return;
      }
      printLine("% Invalid 802.1Q VLAN ID.", "err-msg");
      return;
    }
    if (dev.type === "switch" && (lower.indexOf("ip add ") === 0 || lower.indexOf("ip address ") === 0)) {
      var svItf = dev.interfaces[dev.currentIface];
      if (!svItf || !svItf.isSvi) {
        printLine("% Command only valid on VLAN SVI interfaces.", "err-msg");
        return;
      }
      var svParts = trimmed.split(/\s+/);
      if (svParts.length === 4 && isValidIp(svParts.at(2)) && isValidMask(svParts.at(3))) {
        svItf.ip = svParts.at(2);
        svItf.mask = svParts.at(3);
        if (!dev.svis) dev.svis = {};
        dev.svis[String(svItf.num)] = { id: svItf.num, ip: svItf.ip, mask: svItf.mask, adminUp: svItf.adminUp };
        return;
      }
      printLine("% Incomplete or invalid IP address command.", "err-msg");
      return;
    }
    if (dev.type === "router" && (lower.indexOf("ip add ") === 0 || lower.indexOf("ip address ") === 0)) {
      var curItf = dev.interfaces[dev.currentIface];
      if (curItf.isSub && curItf.dot1q === null) {
        printLine("% Configuring IP routing on a LAN subinterface is only allowed if that subinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q, or ISL VLAN.", "err-msg");
        return;
      }
      var parts = trimmed.split(/\s+/);
      if (parts.length === 4) {
        curItf.ip = parts.at(2);
        curItf.mask = parts.at(3);
        return;
      }
      printLine("% Incomplete or invalid IP address command.", "err-msg");
      return;
    }
    if (dev.type === "router" && lower === "no ipv6 address") {
      dev.interfaces[dev.currentIface].ipv6 = "";
      return;
    }
    if (dev.type === "router" && (lower.indexOf("ipv6 add ") === 0 || lower.indexOf("ipv6 address ") === 0)) {
      var v6Toks = trimmed.split(/\s+/);
      var v6Val = v6Toks.at(2);
      if (v6Val && isValidIpv6Prefix(v6Val)) {
        dev.interfaces[dev.currentIface].ipv6 = v6Val;
        return;
      }
      printLine("% Invalid IPv6 address. Use: ipv6 address <address/prefix>", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("no standby ") === 0) {
      var nsParts = trimmed.substring(11).trim().split(/\s+/);
      var nsGrp = nsParts.at(0);
      var nsIf = dev.interfaces[dev.currentIface];
      if (nsIf && nsIf.hsrp && nsIf.hsrp[nsGrp]) {
        if (nsParts.length > 1 && nsParts.at(1).toLowerCase() === "preempt") {
          nsIf.hsrp[nsGrp].preempt = false;
        } else {
          delete nsIf.hsrp[nsGrp];
        }
      }
      return;
    }
    if (dev.type === "router" && lower.indexOf("standby ") === 0) {
      var sbParts = trimmed.substring(8).trim().split(/\s+/);
      var sbGrp = sbParts.at(0);
      var sbGrpNum = parseInt(sbGrp, 10);
      var sbKw = sbParts.length > 1 ? sbParts.at(1).toLowerCase() : "";
      if (isNaN(sbGrpNum) || sbGrpNum < 0 || sbGrpNum > 255) {
        printLine("% Invalid standby group number (0-255).", "err-msg");
        return;
      }
      var sbIf = dev.interfaces[dev.currentIface];
      if (!sbIf.hsrp) sbIf.hsrp = {};
      if (!sbIf.hsrp[String(sbGrpNum)]) {
        sbIf.hsrp[String(sbGrpNum)] = { vip: "", priority: 100, preempt: false };
      }
      var sbObj = sbIf.hsrp[String(sbGrpNum)];
      if (sbKw === "ip" && sbParts.length >= 3 && isValidIp(sbParts.at(2))) {
        sbObj.vip = sbParts.at(2);
        return;
      }
      if (sbKw === "priority" && sbParts.length >= 3) {
        var pNum = parseInt(sbParts.at(2), 10);
        if (!isNaN(pNum) && pNum >= 0 && pNum <= 255) {
          sbObj.priority = pNum;
          return;
        }
        printLine("% Invalid standby priority (0-255).", "err-msg");
        return;
      }
      if (sbKw === "preempt") {
        sbObj.preempt = true;
        return;
      }
      printLine("% Invalid standby command. Use: standby <grp> <ip <vip>|priority <0-255>|preempt>", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("ip helper-address ") === 0) {
      var helperIp = trimmed.substring(18).trim();
      if (isValidIp(helperIp)) {
        dev.interfaces[dev.currentIface].helperAddress = helperIp;
        return;
      }
      printLine("% Invalid IP address.", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("no ip access-group ") === 0) {
      var noAgParts = trimmed.substring(19).trim().split(/\s+/);
      var noDir = noAgParts.length > 1 ? noAgParts.at(1).toLowerCase() : "";
      if (noDir === "in") {
        dev.interfaces[dev.currentIface].aclIn = null;
        return;
      }
      if (noDir === "out") {
        dev.interfaces[dev.currentIface].aclOut = null;
        return;
      }
      printLine("% Incomplete command. Specify 'in' or 'out'.", "err-msg");
      return;
    }
    if (dev.type === "router" && lower.indexOf("ip access-group ") === 0) {
      var agParts = trimmed.substring(16).trim().split(/\s+/);
      var agNum = agParts.at(0);
      var agDir = agParts.length > 1 ? agParts.at(1).toLowerCase() : "";
      var agParsed = parseInt(agNum, 10);
      if (isNaN(agParsed) || agParsed < 1 || agParsed > 199 || (agDir !== "in" && agDir !== "out")) {
        printLine("% Invalid access-group command. Use: ip access-group <1-199> <in|out>", "err-msg");
        return;
      }
      if (agDir === "in") {
        dev.interfaces[dev.currentIface].aclIn = String(agParsed);
      } else {
        dev.interfaces[dev.currentIface].aclOut = String(agParsed);
      }
      return;
    }
    if (dev.type === "router" && lower === "ip nat inside") {
      if (!dev.nat) dev.nat = { insideIfaces: new Array(), outsideIfaces: new Array(), rules: new Array(), translations: new Array() };
      var outIdx = dev.nat.outsideIfaces.indexOf(dev.currentIface);
      if (outIdx !== -1) dev.nat.outsideIfaces.splice(outIdx, 1);
      if (dev.nat.insideIfaces.indexOf(dev.currentIface) === -1) dev.nat.insideIfaces.push(dev.currentIface);
      dev.interfaces[dev.currentIface].natDir = "inside";
      return;
    }
    if (dev.type === "router" && lower === "ip nat outside") {
      if (!dev.nat) dev.nat = { insideIfaces: new Array(), outsideIfaces: new Array(), rules: new Array(), translations: new Array() };
      var inIdx = dev.nat.insideIfaces.indexOf(dev.currentIface);
      if (inIdx !== -1) dev.nat.insideIfaces.splice(inIdx, 1);
      if (dev.nat.outsideIfaces.indexOf(dev.currentIface) === -1) dev.nat.outsideIfaces.push(dev.currentIface);
      dev.interfaces[dev.currentIface].natDir = "outside";
      return;
    }
    if (dev.type === "router" && (lower === "no ip nat inside" || lower === "no ip nat outside")) {
      if (dev.nat) {
        var i1 = dev.nat.insideIfaces.indexOf(dev.currentIface);
        if (i1 !== -1) dev.nat.insideIfaces.splice(i1, 1);
        var i2 = dev.nat.outsideIfaces.indexOf(dev.currentIface);
        if (i2 !== -1) dev.nat.outsideIfaces.splice(i2, 1);
      }
      dev.interfaces[dev.currentIface].natDir = null;
      return;
    }

    if (dev.type === "switch" && lower.indexOf("channel-group ") === 0) {
      var cgParts = trimmed.split(/\s+/);
      var cgNum = parseInt(cgParts.at(1), 10);
      var cgModeKw = cgParts.length > 2 ? cgParts.at(2).toLowerCase() : "";
      var cgMode = cgParts.length > 3 ? cgParts.at(3).toLowerCase() : "";
      if (isNaN(cgNum) || cgNum < 1 || cgNum > 64 || cgModeKw !== "mode" || (cgMode !== "active" && cgMode !== "passive" && cgMode !== "on")) {
        printLine("% Invalid channel-group command. Use: channel-group <1-64> mode <active|passive|on>", "err-msg");
        return;
      }
      var poKey = "Port-channel" + cgNum;
      if (!dev.portChannels) dev.portChannels = {};
      if (!dev.portChannels[String(cgNum)]) {
        dev.portChannels[String(cgNum)] = { id: cgNum, protocol: cgMode === "on" ? "-" : "LACP", members: new Array() };
      }
      if (!dev.interfaces[poKey]) {
        dev.interfaces[poKey] = {
          short: "Po" + cgNum,
          num: cgNum,
          prefix: "Port-channel",
          mode: "dynamic auto",
          accessVlan: 1,
          nativeVlan: 1,
          allowedVlans: "1-4094",
          adminUp: true,
          isPortChannel: true
        };
        printLine("Creating a port-channel interface Port-channel " + cgNum, "sys-msg");
      }
      var cgIdx;
      for (cgIdx = 0; cgIdx < targetList.length; cgIdx++) {
        var cgIfName = targetList.at(cgIdx);
        var cgIf = dev.interfaces[cgIfName];
        if (!cgIf || cgIf.isPortChannel || cgIf.isSvi) continue;
        cgIf.channelGroup = cgNum;
        cgIf.channelMode = cgMode;
        if (dev.portChannels[String(cgNum)].members.indexOf(cgIfName) === -1) {
          dev.portChannels[String(cgNum)].members.push(cgIfName);
        }
        if (dev.interfaces[poKey].mode === "trunk") {
          cgIf.mode = "trunk";
        }
      }
      renderCables();
      return;
    }

    if (dev.type === "switch" && (lower === "sw mode acc" || lower === "switchport mode access")) {
      var i;
      for (i = 0; i < targetList.length; i++) {
        dev.interfaces[targetList.at(i)].mode = "access";
      }
      updateNodeHighlights();
      return;
    }
    if (dev.type === "switch" && (lower === "sw mode trunk" || lower === "switchport mode trunk")) {
      var i;
      for (i = 0; i < targetList.length; i++) {
        var tName = targetList.at(i);
        var tIf = dev.interfaces[tName];
        tIf.mode = "trunk";
        if (tIf.isPortChannel && dev.portChannels && dev.portChannels[String(tIf.num)]) {
          var mList = dev.portChannels[String(tIf.num)].members;
          var mi;
          for (mi = 0; mi < mList.length; mi++) {
            if (dev.interfaces[mList.at(mi)]) {
              dev.interfaces[mList.at(mi)].mode = "trunk";
            }
          }
        }
      }
      renderCables();
      return;
    }
    if (dev.type === "switch" && (lower.indexOf("sw acc vlan ") === 0 || lower.indexOf("switchport access vlan ") === 0)) {
      var tokens = trimmed.split(/\s+/);
      var vToken = tokens.at(tokens.length - 1);
      var vId = parseInt(vToken, 10);
      if (!isNaN(vId) && vId >= 1 && vId <= 4094) {
        if (!dev.vlans[vToken]) {
          dev.vlans[vToken] = { id: vId, name: "VLAN" + padVlanId(vId), status: "active", protected: false };
          printLine("% Access VLAN does not exist. Creating vlan " + vId, "sys-msg");
        }
        var i;
        for (i = 0; i < targetList.length; i++) {
          dev.interfaces[targetList.at(i)].accessVlan = vId;
        }
        updateNodeHighlights();
        return;
      }
      printLine("% Invalid VLAN ID.", "err-msg");
      return;
    }
    if (dev.type === "switch" && (lower === "no switchport trunk native vlan" || lower === "no sw trunk native vlan")) {
      var i;
      for (i = 0; i < targetList.length; i++) {
        dev.interfaces[targetList.at(i)].nativeVlan = 1;
      }
      return;
    }
    if (dev.type === "switch" && lower.indexOf("switchport trunk native vlan ") === 0) {
      var nTok = trimmed.split(/\s+/).at(4);
      var nId = parseInt(nTok, 10);
      if (!isNaN(nId) && nId >= 1 && nId <= 4094) {
        var i;
        for (i = 0; i < targetList.length; i++) {
          var ntIf = dev.interfaces[targetList.at(i)];
          ntIf.nativeVlan = nId;
          if (ntIf.isPortChannel && dev.portChannels && dev.portChannels[String(ntIf.num)]) {
            var nmList = dev.portChannels[String(ntIf.num)].members;
            var nmi;
            for (nmi = 0; nmi < nmList.length; nmi++) {
              if (dev.interfaces[nmList.at(nmi)]) dev.interfaces[nmList.at(nmi)].nativeVlan = nId;
            }
          }
        }
        return;
      }
    }
    if (dev.type === "switch" && lower.indexOf("switchport trunk allowed vlan ") === 0) {
      var aList = trimmed.split(/\s+/).at(4);
      if (aList) {
        var i;
        for (i = 0; i < targetList.length; i++) {
          var alIf = dev.interfaces[targetList.at(i)];
          alIf.allowedVlans = aList;
          if (alIf.isPortChannel && dev.portChannels && dev.portChannels[String(alIf.num)]) {
            var amList = dev.portChannels[String(alIf.num)].members;
            var ami;
            for (ami = 0; ami < amList.length; ami++) {
              if (dev.interfaces[amList.at(ami)]) dev.interfaces[amList.at(ami)].allowedVlans = aList;
            }
          }
        }
        return;
      }
    }
    if (dev.type === "switch" && (lower === "no switchport port-security" || lower === "no sw port-security")) {
      var i;
      for (i = 0; i < targetList.length; i++) {
        var psIf = dev.interfaces[targetList.at(i)];
        psIf.portSecurity = { enabled: false, maxMac: 1, sticky: false, violation: "shutdown", stickyMacs: new Array() };
      }
      return;
    }
    if (dev.type === "switch" && (lower.indexOf("switchport port-security") === 0 || lower.indexOf("sw port-security") === 0)) {
      var psNorm = lower.replace(/^sw\s+/, "switchport ");
      var psTokens = psNorm.split(/\s+/);
      var i;
      for (i = 0; i < targetList.length; i++) {
        var ifName = targetList.at(i);
        var psIf = dev.interfaces[ifName];
        if (!psIf.portSecurity) {
          psIf.portSecurity = { enabled: false, maxMac: 1, sticky: false, violation: "shutdown", stickyMacs: new Array() };
        }
        if (psIf.mode !== "access") {
          printLine("Command rejected: " + ifName + " is not an access port.", "err-msg");
          continue;
        }
        if (psTokens.length === 2) {
          psIf.portSecurity.enabled = true;
        } else if (psTokens.at(2) === "maximum" && psTokens.length === 4) {
          var mVal = parseInt(psTokens.at(3), 10);
          if (!isNaN(mVal) && mVal >= 1 && mVal <= 132) {
            psIf.portSecurity.maxMac = mVal;
          } else {
            printLine("% Invalid maximum MAC count (1-132).", "err-msg");
          }
        } else if (psTokens.at(2) === "mac-address" && psTokens.at(3) === "sticky") {
          psIf.portSecurity.sticky = true;
          var peerLink = getLinkForPort(dev.name, ifName);
          if (peerLink && devices[peerLink.peerDev] && devices[peerLink.peerDev].interfaces[peerLink.peerPort]) {
            var peerMac = devices[peerLink.peerDev].interfaces[peerLink.peerPort].mac;
            if (peerMac && psIf.portSecurity.stickyMacs.indexOf(peerMac) === -1) {
              psIf.portSecurity.stickyMacs.push(peerMac);
            }
          }
        } else if (psTokens.at(2) === "violation" && (psTokens.at(3) === "shutdown" || psTokens.at(3) === "restrict" || psTokens.at(3) === "protect")) {
          psIf.portSecurity.violation = psTokens.at(3);
        } else {
          printLine("% Invalid input detected at '^' marker.", "err-msg");
        }
      }
      return;
    }

    printLine("% Invalid input detected at '^' marker.", "err-msg");
  }
}

function matchDevicePrefix(targetStr, curId, curHost) {
  if (!targetStr) return true;
  var tokens = targetStr.replace(/and/gi, ",").split(",");
  var i;
  for (i = 0; i < tokens.length; i++) {
    var t = tokens[i].trim().toLowerCase();
    if (!t) continue;
    if (curId && t === curId.toLowerCase()) return true;
    if (curHost && t === curHost.toLowerCase()) return true;
    if (curId && t.indexOf(curId.toLowerCase()) !== -1 && t.length === curId.length) return true;
  }
  return false;
}

function extractDeviceCommands(rawText) {
  var curDev = getDevice();
  var curId = curDev && curDev.id ? curDev.id : "";
  var curHost = curDev && curDev.hostname ? curDev.hostname : "";
  var lines = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  var segments = new Array();
  var i;
  for (i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line || line.indexOf("[EXACT COMMANDS]") === 0 || line.indexOf("[HINT]") === 0 || line.indexOf("[CONCEPT") === 0 || line.indexOf("[SOLUTION]") === 0) continue;
    var pipeParts = line.split("|");
    var p;
    for (p = 0; p < pipeParts.length; p++) {
      var seg = pipeParts[p].trim();
      if (seg) segments.push(seg);
    }
  }
  var cleanLines = new Array();
  for (var s = 0; s < segments.length; s++) {
    var item = segments[s];
    if (item.indexOf("then ") === 0) item = item.slice(5).trim();
    var colonIdx = item.indexOf(":");
    if (colonIdx > 0 && colonIdx < 55 && item.indexOf("ipv6") === -1 && item.indexOf("http") === -1) {
      var prefix = item.slice(0, colonIdx).trim();
      var target = prefix.indexOf("On ") === 0 ? prefix.slice(3).trim() : prefix;
      if (!matchDevicePrefix(target, curId, curHost)) continue;
      item = item.slice(colonIdx + 1).trim();
    }
    var arrowParts = item.split("->");
    for (var j = 0; j < arrowParts.length; j++) {
      var cmd = arrowParts[j].trim();
      if (cmd.indexOf("then ") === 0) cmd = cmd.slice(5).trim();
      if (cmd) cleanLines.push(cmd);
    }
  }
  return cleanLines;
}

cliInput.addEventListener("paste", function(e) {
  var clip = e.clipboardData || window.clipboardData;
  if (!clip) return;
  var text = clip.getData("text");
  if (!text) return;
  e.preventDefault();
  runCommandLinesBatch(text);
});

cliInput.addEventListener("input", function() {
  var val = cliInput.value || "";
  if (val.indexOf("\n") === -1 && val.indexOf("\r") === -1 && val.indexOf("->") === -1) return; cliInput.value = ""; runCommandLinesBatch(val); return;
  cliInput.value = "";
  var lines = val.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim().replace(/^On\s+[A-Za-z0-9_-]+:\s*/i, "");
    if (line.length > 0) {
      processCommand(line);
      evaluateMission();
    }
  }
});

function autoCompleteCommand(dev, rawText) {
  var trimmed = rawText.replace(/^\s+/, "");
  if (!trimmed) return rawText;
  var words = trimmed.split(/\s+/);
  var lastWord = words.at(words.length - 1).toLowerCase();
  if (!lastWord) return rawText;

  var dict = new Array(
    "enable", "configure", "terminal", "hostname", "interface", "range",
    "ip", "address", "route", "dhcp", "excluded-address", "pool",
    "network", "default-router", "dns-server", "helper-address",
    "access-list", "access-group", "nat", "inside", "outside",
    "source", "list", "overload", "router", "ospf", "router-id",
    "passive-interface", "area", "encapsulation", "dot1Q",
    "shutdown", "switchport", "mode", "access", "trunk",
    "native", "allowed", "vlan", "name", "port-security",
    "maximum", "mac-address", "sticky", "violation", "restrict", "protect",
    "channel-group", "active", "port-channel", "etherchannel", "summary",
    "standby", "priority", "preempt",
    "ipv6", "unicast-routing",
    "spanning-tree",
    "show", "running-config", "brief", "status", "interfaces",
    "protocols", "binding", "access-lists", "translations",
    "copy", "startup-config", "write", "ping", "ipconfig", "ipv6config",
    "clear", "exit", "end",
    "GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2",
    "FastEthernet0/1", "FastEthernet0/11", "FastEthernet0/24", "Port-channel1"
  );

  var matches = new Array();
  for (var i = 0; i < dict.length; i++) {
    var candidate = dict.at(i);
    if (candidate.toLowerCase().indexOf(lastWord) === 0) {
      matches.push(candidate);
    }
  }

  if (matches.length === 1) {
    words.pop();
    words.push(matches.at(0));
    return words.join(" ") + " ";
  } else if (matches.length > 1) {
    printLine(getPromptString(dev) + " " + rawText);
    printLine(matches.join("  "), "sys-msg");
  }
  return rawText;
}

function runCliShortcut(action) {
  var dev = getDevice();
  if (!dev || !cliInput) return;
  if (action === "__TAB__") {
    cliInput.value = autoCompleteCommand(dev, cliInput.value);
    cliInput.focus();
    return;
  }
  if (action === "__UP__") {
    if (dev.history.length > 0 && dev.historyIndex > 0) {
      dev.historyIndex--;
      cliInput.value = dev.history.at(dev.historyIndex);
    }
    cliInput.focus();
    return;
  }
  if (action === "__DOWN__") {
    if (dev.historyIndex < dev.history.length - 1) {
      dev.historyIndex++;
      cliInput.value = dev.history.at(dev.historyIndex);
    } else {
      dev.historyIndex = dev.history.length;
      cliInput.value = "";
    }
    cliInput.focus();
    return;
  }
  var cmdToRun = action;
  if (dev.type !== "pc" && dev.type !== "server") {
    if (dev.mode.indexOf("config") === 0 && cmdToRun.indexOf("sh ") === 0) {
      cmdToRun = "do " + cmdToRun;
    }
  }
  cliInput.value = "";
  processCommand(cmdToRun);
  evaluateMission();
  cliInput.focus();
}

cliInput.addEventListener("keydown", function(e) {
  var dev = getDevice();
  if (e.key === "Enter") {
    var cmd = cliInput.value;
    cliInput.value = "";
    processCommand(cmd);
    evaluateMission();
  } else if (e.key === "Tab") {
    e.preventDefault();
    cliInput.value = autoCompleteCommand(dev, cliInput.value);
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
function resetCurrentLab() {
  switchMission(currentMission);
  var statusEl = document.getElementById("cabling-status");
  if (statusEl) {
    statusEl.textContent = "Lab reset to clean state (" + currentMission.toUpperCase() + ")";
  }
}
var missionBaseDevices = new Array();

function setupTopologyForMission(missionId) {
  links = new Array();
  pendingCable = null;
  if (missionId === "boot1") {
    devices = {
      PC1: createPCState("PC1", "PC1", "PC1 (192.168.1.10)", 30, 184, false),
      PC2: createPCState("PC2", "PC2", "PC2 (192.168.1.20)", 60, 184, false)
    };
    activeDeviceId = "PC1";
  } else if (missionId === "boot2") {
    devices = {
      PC1: createPCState("PC1", "PC1", "PC1 (192.168.1.10)", 20, 184, false),
      SW1: createSwitchState("SW1", "SW1", "Access Switch", 44, 96),
      PC2: createPCState("PC2", "PC2", "PC2 (192.168.1.20)", 68, 184, false)
    };
    activeDeviceId = "PC1";
  } else if (missionId === "boot3") {
    devices = {
      R1: createRouterState("R1", "R1", "Router Gateway", 44, 4),
      SW1: createSwitchState("SW1", "SW1", "Access Switch", 44, 96),
      PC1: createPCState("PC1", "PC1", "PC1 (192.168.1.10)", 44, 184, false)
    };
    activeDeviceId = "R1";
  } else if (missionId === "ticket101") {
    devices = {
      "HQ-RTR": createRouterState("HQ-RTR", "HQ-RTR", "Core Gateway", 44, 4),
      "Office-SW": createSwitchState("Office-SW", "Office-SW", "Floor 1 Switch", 44, 96),
      "Sales-PC": createPCState("Sales-PC", "Sales-PC", "Sales (VLAN 10)", 12, 184, false),
      "HR-PC": createPCState("HR-PC", "HR-PC", "HR Dept (VLAN 20)", 44, 184, false),
      "File-Srv": createPCState("File-Srv", "File-Srv", "File Srv (VLAN 30)", 76, 184, true)
    };
    activeDeviceId = "HQ-RTR";
      } else if (missionId === "ticket102") {
    devices = {
      "Branch-RTR": createRouterState("Branch-RTR", "Branch-RTR", "Branch WAN", 22, 4),
      "HQ-Core-RTR": createRouterState("HQ-Core-RTR", "HQ-Core-RTR", "HQ Core RTR", 68, 4),
      "Branch-SW": createSwitchState("Branch-SW", "Branch-SW", "Branch Access", 22, 96),
      "Branch-PC1": createPCState("Branch-PC1", "Branch-PC1", "Desk 1 (10.10.1.10)", 8, 184, false),
      "Branch-PC2": createPCState("Branch-PC2", "Branch-PC2", "Desk 2 (10.10.1.20)", 38, 184, false),
      "App-Srv": createPCState("App-Srv", "App-Srv", "HQ App Srv (10.20.1.10)", 68, 184, true)
    };
    activeDeviceId = "Branch-RTR";
  } else if (missionId === "ticket103") {
    devices = {
      "Edge-RTR": createRouterState("Edge-RTR", "Edge-RTR", "Hospital Edge", 44, 4),
      "Core-SW": createSwitchState("Core-SW", "Core-SW", "Core Switch", 44, 96),
      "Nurse-PC": createPCState("Nurse-PC", "Nurse-PC", "Nurse (VLAN 10)", 12, 184, false),
      "Guest-PC": createPCState("Guest-PC", "Guest-PC", "Guest (VLAN 20)", 44, 184, false),
      "EHR-Srv": createPCState("EHR-Srv", "EHR-Srv", "EHR Srv (VLAN 30)", 76, 184, true),
      "ISP-Srv": createPCState("ISP-Srv", "ISP-Srv", "ISP Cloud (.225)", 76, 4, true)
    };
    activeDeviceId = "Edge-RTR";
      } else if (missionId === "ticket104") {
    devices = {
      "HQ-RTR": createRouterState("HQ-RTR", "HQ-RTR", "HQ DHCP & WAN", 24, 24),
      "Branch-RTR": createRouterState("Branch-RTR", "Branch-RTR", "Branch Relay RTR", 64, 24),
      "HQ-Srv": createPCState("HQ-Srv", "HQ-Srv", "HQ App Server", 14, 150, true),
      "Branch-SW": createSwitchState("Branch-SW", "Branch-SW", "Branch Switch", 64, 150),
      "Branch-PC1": createPCState("Branch-PC1", "Branch-PC1", "Branch PC1 (DHCP)", 46, 270, false),
      "Branch-PC2": createPCState("Branch-PC2", "Branch-PC2", "Branch PC2 (DHCP)", 78, 270, false)
    };
    activeDeviceId = "HQ-RTR";
  } else if (missionId === "ticket105") {
    devices = {
      "Core-SW1": createSwitchState("Core-SW1", "Core-SW1", "Core 2960 (Root)", 34, 24),
      "Dist-SW2": createSwitchState("Dist-SW2", "Dist-SW2", "Dist 2960", 66, 24),
      "Access-SW3": createSwitchState("Access-SW3", "Access-SW3", "Access 2960", 50, 140),
      "Admin-PC": createPCState("Admin-PC", "Admin-PC", "Admin (VLAN 10)", 16, 265, false),
      "Staff-PC": createPCState("Staff-PC", "Staff-PC", "Staff (VLAN 20)", 50, 265, false),
      "Web-Srv": createPCState("Web-Srv", "Web-Srv", "Web Srv (VLAN 10)", 82, 265, true)
    };
    activeDeviceId = "Core-SW1";
  } else if (missionId === "ticket106") {
    devices = {
      "Core-SW1": createSwitchState("Core-SW1", "Core-SW1", "Core L3 Switch", 24, 34),
      "Dist-SW2": createSwitchState("Dist-SW2", "Dist-SW2", "Dist Switch", 64, 34),
      "Eng-PC1": createPCState("Eng-PC1", "Eng-PC1", "Eng-PC1 (VLAN 10)", 24, 196, false),
      "Eng-PC2": createPCState("Eng-PC2", "Eng-PC2", "Eng-PC2 (VLAN 20)", 64, 196, false)
    };
    activeDeviceId = "Core-SW1";
  } else if (missionId === "ticket107") {
    devices = {
      "R1-Active": createRouterState("R1-Active", "R1-Active", "Primary ISP GW", 20, 20),
      "R2-Standby": createRouterState("R2-Standby", "R2-Standby", "Backup ISP GW", 62, 20),
      "Core-SW": createSwitchState("Core-SW", "Core-SW", "Core Switch", 41, 130),
      "Finance-PC": createPCState("Finance-PC", "Finance-PC", "Finance (.10.10)", 18, 244, false),
      "Cloud-Srv": createPCState("Cloud-Srv", "Cloud-Srv", "Cloud Srv (10.50.0.10)", 66, 244, true)
    };
    activeDeviceId = "R1-Active";
  } else if (missionId === "ticket108") {
    devices = {
      "Branch-RTR": createRouterState("Branch-RTR", "Branch-RTR", "Branch IPv6 Edge", 24, 42),
      "Cloud-RTR": createRouterState("Cloud-RTR", "Cloud-RTR", "Cloud IPv6 Core", 64, 42),
      "Dev-PC1": createPCState("Dev-PC1", "Dev-PC1", "Dev-PC1 (IPv6)", 24, 192, false),
      "Cloud-App-Srv": createPCState("Cloud-App-Srv", "Cloud-App-Srv", "Cloud App (IPv6)", 64, 192, true)
    };
    activeDeviceId = "Branch-RTR";
  } else if (missionId === "ticket110") {
    devices = {
      "Edge-FW-RTR": createRouterState("Edge-FW-RTR", "Edge-FW-RTR", "Firewall Router", 44, 4),
      "Core-SW": createSwitchState("Core-SW", "Core-SW", "Core Switch", 44, 96),
      "Staff-PC": createPCState("Staff-PC", "Staff-PC", "Staff (VLAN 10)", 10, 184, false),
      "Guest-PC": createPCState("Guest-PC", "Guest-PC", "Guest (VLAN 20)", 37, 184, false),
      "DMZ-Web-Srv": createPCState("DMZ-Web-Srv", "DMZ-Web-Srv", "DMZ Web (VLAN 40)", 64, 184, true),
      "ISP-Client": createPCState("ISP-Client", "ISP-Client", "ISP Client (.225)", 76, 4, true)
    };
    activeDeviceId = "Edge-FW-RTR";
  } else if (missionId === "ticket111") {
    devices = {
      "HQ-Border-RTR": createRouterState("HQ-Border-RTR", "HQ-Border-RTR", "HQ Border RTR", 32, 20),
      "Branch-Area10-RTR": createRouterState("Branch-Area10-RTR", "Branch-Area10-RTR", "Branch OSPF RTR", 68, 20),
      "Area10-SW": createSwitchState("Area10-SW", "Area10-SW", "Branch Access SW", 68, 130),
      "Branch-User-PC": createPCState("Branch-User-PC", "Branch-User-PC", "Branch PC (.10)", 68, 250, false),
      "Cloud-ISP-Srv": createPCState("Cloud-ISP-Srv", "Cloud-ISP-Srv", "Cloud Gateway (8.8.8.8)", 14, 20, true)
    };
    activeDeviceId = "HQ-Border-RTR";
  } else if (missionId === "ticket112") {
    devices = {
      "Dist-RTR": createRouterState("Dist-RTR", "Dist-RTR", "DHCP Server RTR", 44, 4),
      "Access-SW": createSwitchState("Access-SW", "Access-SW", "Secure Access SW", 44, 96),
      "HR-PC1": createPCState("HR-PC1", "HR-PC1", "HR Host 1 (V10)", 15, 184, false),
      "HR-PC2": createPCState("HR-PC2", "HR-PC2", "HR Host 2 (V10)", 44, 184, false),
      "Rogue-PC": createPCState("Rogue-PC", "Rogue-PC", "Rogue DHCP PC", 73, 184, false)
    };
    activeDeviceId = "Access-SW";
  } else if (missionId === "ticket113") {
    devices = {
      "Core-RTR": createRouterState("Core-RTR", "Core-RTR", "Core Hardened RTR", 36, 30),
      "Mgmt-SW": createSwitchState("Mgmt-SW", "Mgmt-SW", "Mgmt Switch", 64, 30),
      "Admin-PC": createPCState("Admin-PC", "Admin-PC", "Admin Workstation", 24, 190, false),
      "Syslog-NTP-Srv": createPCState("Syslog-NTP-Srv", "Syslog-NTP-Srv", "Syslog & NTP Srv", 76, 190, true)
    };
    activeDeviceId = "Core-RTR";
  } else if (missionId === "ticket109") {
    var hq109 = createRouterState("HQ-RTR", "HQ-RTR", "HQ Router (ROAS)", 44, 16);
    var fl2Sw = createSwitchState("Floor2-SW", "Floor2-SW", "Floor 2 Switch", 44, 118);
    var uPc1 = createPCState("User-PC1", "User-PC1", "User-PC1 (VLAN 10)", 12, 224, false);
    var uPc2 = createPCState("User-PC2", "User-PC2", "User-PC2 (VLAN 20)", 44, 224, false);
    var pSrv = createPCState("Print-Srv", "Print-Srv", "Print Srv (VLAN 30)", 76, 224, true);

    fl2Sw.vlans["10"] = { id: 10, name: "Users", status: "active", protected: false };
    fl2Sw.vlans["20"] = { id: 20, name: "Operations", status: "active", protected: false };
    fl2Sw.vlans["30"] = { id: 30, name: "Servers", status: "active", protected: false };
    fl2Sw.vlans["99"] = { id: 99, name: "Parking", status: "active", protected: false };

    // FAULT #1: Native VLAN mismatch (99 instead of 1)
    fl2Sw.interfaces["GigabitEthernet0/1"].mode = "trunk";
    fl2Sw.interfaces["GigabitEthernet0/1"].nativeVlan = 99;
    // FAULT #3: User-PC1 assigned to wrong VLAN (99 instead of 10)
    fl2Sw.interfaces["FastEthernet0/1"].mode = "access";
    fl2Sw.interfaces["FastEthernet0/1"].accessVlan = 99;
    fl2Sw.interfaces["FastEthernet0/2"].mode = "access";
    fl2Sw.interfaces["FastEthernet0/2"].accessVlan = 20;
    fl2Sw.interfaces["FastEthernet0/3"].mode = "access";
    fl2Sw.interfaces["FastEthernet0/3"].accessVlan = 30;

    hq109.interfaces["GigabitEthernet0/0"].adminUp = true;
    hq109.interfaces["GigabitEthernet0/0.10"] = { short: "Gi0/0.10", parent: "GigabitEthernet0/0", ip: "192.168.10.1", mask: "255.255.255.0", adminUp: true, isSub: true, dot1q: 10, ipv6: "", hsrp: {} };
    // FAULT #2: Subinterface Gi0/0.20 is administratively down
    hq109.interfaces["GigabitEthernet0/0.20"] = { short: "Gi0/0.20", parent: "GigabitEthernet0/0", ip: "192.168.20.1", mask: "255.255.255.0", adminUp: false, isSub: true, dot1q: 20, ipv6: "", hsrp: {} };
    hq109.interfaces["GigabitEthernet0/0.30"] = { short: "Gi0/0.30", parent: "GigabitEthernet0/0", ip: "192.168.30.1", mask: "255.255.255.0", adminUp: true, isSub: true, dot1q: 30, ipv6: "", hsrp: {} };

    uPc1.interfaces["FastEthernet0"].ip = "192.168.10.10";
    uPc1.interfaces["FastEthernet0"].mask = "255.255.255.0";
    uPc1.interfaces["FastEthernet0"].gateway = "192.168.10.1";

    uPc2.interfaces["FastEthernet0"].ip = "192.168.20.10";
    uPc2.interfaces["FastEthernet0"].mask = "255.255.255.0";
    uPc2.interfaces["FastEthernet0"].gateway = "192.168.20.1";

    pSrv.interfaces["FastEthernet0"].ip = "192.168.30.10";
    pSrv.interfaces["FastEthernet0"].mask = "255.255.255.0";
    pSrv.interfaces["FastEthernet0"].gateway = "192.168.30.1";

    devices = {
      "HQ-RTR": hq109,
      "Floor2-SW": fl2Sw,
      "User-PC1": uPc1,
      "User-PC2": uPc2,
      "Print-Srv": pSrv
    };
    links.push({ devA: "HQ-RTR", portA: "GigabitEthernet0/0", devB: "Floor2-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "User-PC1", portA: "FastEthernet0", devB: "Floor2-SW", portB: "FastEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "User-PC2", portA: "FastEthernet0", devB: "Floor2-SW", portB: "FastEthernet0/2", cableType: "straight", validCable: true });
    links.push({ devA: "Print-Srv", portA: "FastEthernet0", devB: "Floor2-SW", portB: "FastEthernet0/3", cableType: "straight", validCable: true });
    activeDeviceId = "Floor2-SW";

  } else if (missionId === "sandbox") {
    devices = {
      R1: createRouterState("R1", "R1", "Core Router", 44, 16),
      SW1: createSwitchState("SW1", "SW1", "Access Switch", 44, 118)
    };
    activeDeviceId = "R1";


  } else {
    devices = {
      R1: createRouterState("R1", "Router", "Router (2911)", 44, 4),
      SW1: createSwitchState("SW1", "Switch", "Switch (2960)", 44, 96),
      PC1: createPCState("PC1", "PC1", "PC1 (VLAN 10)", 20, 184, false),
      PC2: createPCState("PC2", "PC2", "PC2 (VLAN 20)", 68, 184, false)
    };
    activeDeviceId = "R1";
  }
  renderTopologyUI();
  switchDevice(activeDeviceId);
  renderCables();
  missionBaseDevices = Object.keys(devices);
}
function addSandboxDevice(type) {
  var prefix = "PC";
  if (type === "router") prefix = "R";
  else if (type === "switch") prefix = "SW";
  else if (type === "server") prefix = "SRV";

  var num = 1;
  while (devices[prefix + num]) {
    num++;
  }
  var newId = prefix + num;
  var count = Object.keys(devices).length;
  var leftPct = 14 + ((count * 17) % 68);
  var topPx = type === "router" ? 16 : (type === "switch" ? 110 : 196);

  if (type === "router") {
    devices[newId] = createRouterState(newId, newId, "Router (2911)", leftPct, topPx);
  } else if (type === "switch") {
    devices[newId] = createSwitchState(newId, newId, "Switch (2960)", leftPct, topPx);
  } else if (type === "server") {
    devices[newId] = createPCState(newId, newId, "Server", leftPct, topPx, true);
  } else {
    devices[newId] = createPCState(newId, newId, "Host PC", leftPct, topPx, false);
  }

  renderTopologyUI();
  switchDevice(newId);
  renderCables();
  cablingStatus.textContent = "Added " + newId + " to topology (drag to position).";
}

function deleteSelectedDevice() {
  var keys = Object.keys(devices);
  if (keys.length <= 1) {
    cablingStatus.textContent = "Cannot delete the last remaining device.";
    return;
  }
  var targetId = activeDeviceId;
  var keptLinks = new Array();
  for (var i = 0; i < links.length; i++) {
    var lk = links.at(i);
    if (lk.devA !== targetId && lk.devB !== targetId) {
      keptLinks.push(lk);
    }
  }
  links = keptLinks;
  delete devices[targetId];
  var nextId = Object.keys(devices).at(0);
  renderTopologyUI();
  switchDevice(nextId);
  renderCables();
  cablingStatus.textContent = "Removed " + targetId + " and its attached cables.";
}
function loadSandboxTemplate(tpl) {
  if (!tpl) return;
  if (currentMission !== "sandbox") {
    currentMission = "sandbox";
    var sel = document.getElementById("mission-select");
    if (sel) sel.value = "sandbox";
  }
  links = new Array();
  if (tpl === "ospf_wan") {
    devices = {
      "HQ-RTR": createRouterState("HQ-RTR", "HQ-RTR", "HQ Core (2911)", 24, 30),
      "BR-RTR": createRouterState("BR-RTR", "BR-RTR", "Branch (2911)", 64, 30),
      "HQ-SW": createSwitchState("HQ-SW", "HQ-SW", "HQ Switch", 24, 150),
      "BR-SW": createSwitchState("BR-SW", "BR-SW", "Branch Switch", 64, 150),
      "HQ-PC": createPCState("HQ-PC", "HQ-PC", "HQ Host", 24, 270, false),
      "BR-PC": createPCState("BR-PC", "BR-PC", "Branch Host", 64, 270, false)
    };
    links.push({ devA: "HQ-RTR", portA: "GigabitEthernet0/0", devB: "BR-RTR", portB: "GigabitEthernet0/0", cableType: "crossover", validCable: true });
    links.push({ devA: "HQ-RTR", portA: "GigabitEthernet0/1", devB: "HQ-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "BR-RTR", portA: "GigabitEthernet0/1", devB: "BR-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "HQ-SW", portA: "FastEthernet0/1", devB: "HQ-PC", portB: "FastEthernet0", cableType: "straight", validCable: true });
    links.push({ devA: "BR-SW", portA: "FastEthernet0/1", devB: "BR-PC", portB: "FastEthernet0", cableType: "straight", validCable: true });
    activeDeviceId = "HQ-RTR";
  } else if (tpl === "campus_3sw") {
    devices = {
      "Core-SW": createSwitchState("Core-SW", "Core-SW", "Core Switch", 44, 24),
      "Dist-SW1": createSwitchState("Dist-SW1", "Dist-SW1", "Dist Switch 1", 22, 145),
      "Dist-SW2": createSwitchState("Dist-SW2", "Dist-SW2", "Dist Switch 2", 66, 145),
      "Sales-PC": createPCState("Sales-PC", "Sales-PC", "Sales Host", 22, 265, false),
      "Eng-PC": createPCState("Eng-PC", "Eng-PC", "Eng Host", 66, 265, false)
    };
    links.push({ devA: "Core-SW", portA: "GigabitEthernet0/1", devB: "Dist-SW1", portB: "GigabitEthernet0/1", cableType: "crossover", validCable: true });
    links.push({ devA: "Core-SW", portA: "GigabitEthernet0/2", devB: "Dist-SW2", portB: "GigabitEthernet0/1", cableType: "crossover", validCable: true });
    links.push({ devA: "Dist-SW1", portA: "GigabitEthernet0/2", devB: "Dist-SW2", portB: "GigabitEthernet0/2", cableType: "crossover", validCable: true });
    links.push({ devA: "Dist-SW1", portA: "FastEthernet0/1", devB: "Sales-PC", portB: "FastEthernet0", cableType: "straight", validCable: true });
    links.push({ devA: "Dist-SW2", portA: "FastEthernet0/1", devB: "Eng-PC", portB: "FastEthernet0", cableType: "straight", validCable: true });
    activeDeviceId = "Core-SW";
  } else if (tpl === "dmz_ent") {
    devices = {
      "Edge-RTR": createRouterState("Edge-RTR", "Edge-RTR", "Edge Router", 44, 24),
      "ISP-Srv": createPCState("ISP-Srv", "ISP-Srv", "Public Cloud", 76, 24, true),
      "LAN-SW": createSwitchState("LAN-SW", "LAN-SW", "Internal LAN", 22, 150),
      "DMZ-SW": createSwitchState("DMZ-SW", "DMZ-SW", "DMZ Switch", 66, 150),
      "Staff-PC": createPCState("Staff-PC", "Staff-PC", "Staff PC", 22, 270, false),
      "Web-Srv": createPCState("Web-Srv", "Web-Srv", "DMZ Web Srv", 66, 270, true)
    };
    links.push({ devA: "Edge-RTR", portA: "GigabitEthernet0/0", devB: "ISP-Srv", portB: "FastEthernet0", cableType: "crossover", validCable: true });
    links.push({ devA: "Edge-RTR", portA: "GigabitEthernet0/1", devB: "LAN-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "Edge-RTR", portA: "GigabitEthernet0/2", devB: "DMZ-SW", portB: "GigabitEthernet0/1", cableType: "straight", validCable: true });
    links.push({ devA: "LAN-SW", portA: "FastEthernet0/1", devB: "Staff-PC", portB: "FastEthernet0", cableType: "straight", validCable: true });
    links.push({ devA: "DMZ-SW", portA: "FastEthernet0/1", devB: "Web-Srv", portB: "FastEthernet0", cableType: "straight", validCable: true });
    activeDeviceId = "Edge-RTR";
  }
  var tplSel = document.getElementById("sandbox-template-select");
  if (tplSel) tplSel.value = "";
  renderTopologyUI();
  switchDevice(activeDeviceId);
  renderCables();
  evaluateMission();
  setStatus("Loaded Sandbox Template! Turn up router ports (no shut) and practice.");
}




function renameSelectedDevice() {
  var oldId = activeDeviceId;
  var dev = devices[oldId];
  if (!dev) return;

  var rawName = prompt("Enter new name for " + oldId + " (letters, numbers, hyphens):", oldId);
  if (!rawName) return;

  var newId = rawName.trim().replace(/\s+/g, "-");
  if (!newId || newId === oldId) return;

  if (devices[newId]) {
    cablingStatus.textContent = "A device named '" + newId + "' already exists.";
    return;
  }

  dev.id = newId;
  dev.hostname = newId;
  devices[newId] = dev;
  delete devices[oldId];

  for (var i = 0; i < links.length; i++) {
    var lk = links.at(i);
    if (lk.devA === oldId) lk.devA = newId;
    if (lk.devB === oldId) lk.devB = newId;
  }

  activeDeviceId = newId;
  renderTopologyUI();
  switchDevice(newId);
  renderCables();
  cablingStatus.textContent = "Renamed " + oldId + " to " + newId + ".";
}


function switchMission(missionId) {
  currentMission = missionId || "mission1";
  var tagEl = document.querySelector(".mission-tag");
  var titleEl = document.getElementById("mission-title");
  var storyEl = document.getElementById("mission-story");
  setupTopologyForMission(currentMission);
    if (currentMission === "ticket106") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #106";
    if (titleEl) titleEl.textContent = "Core Uplinks Saturated: EtherChannel LACP";
    if (storyEl) storyEl.textContent = "TICKET: 'The single uplink between Core-SW1 and Dist-SW2 is saturated! Bundle Gi0/1-2 with LACP (channel-group 1 mode active), configure Port-channel1 as an 802.1Q trunk, configure VLAN 10/20 SVIs on Core-SW1 (10.10.10.1 & 10.10.20.1), and verify Eng-PC1 pings Eng-PC2.'";
  } else if (currentMission === "ticket107") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #107";
    if (titleEl) titleEl.textContent = "ISP Gateway Failover: HSRP Redundancy";
    if (storyEl) storyEl.textContent = "TICKET: 'Eliminate the single point of failure! Configure HSRP Group 1 with VIP 192.168.10.254 on R1-Active (priority 110, preempt) and R2-Standby (priority 100), connect Cloud-Srv (10.50.0.10/24) on VLAN 50, and verify Finance-PC reaches Cloud-Srv even if R1-Active goes down!'";
  } else if (currentMission === "ticket108") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #108";
    if (titleEl) titleEl.textContent = "Cloud Branch Migration: IPv6 Dual-Stack";
    if (storyEl) storyEl.textContent = "TICKET: 'Enable ipv6 unicast-routing on Branch-RTR & Cloud-RTR, assign IPv6 addresses (2001:db8:1::/64, 2001:db8:ffff::/64, 2001:db8:2::/64), add static IPv6 routes, configure Dev-PC1 & Cloud-App-Srv, and verify IPv6 ping across the WAN!'";
  } else if (currentMission === "ticket110") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #110";
    if (titleEl) titleEl.textContent = "Branch Firewall & DMZ Isolation";
    if (storyEl) storyEl.textContent = "TICKET: 'Protect internal hosts while allowing external web traffic. Configure Extended ACL 110 on Edge-FW-RTR to permit TCP HTTP/HTTPS to DMZ-Web-Srv (172.16.40.10) and block DMZ-to-Internal (192.168.0.0/16) traffic, plus PAT overload on Gi0/1.'";
  } else if (currentMission === "ticket111") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #111";
    if (titleEl) titleEl.textContent = "Multi-Area OSPF & Default Route Injection";
    if (storyEl) storyEl.textContent = "TICKET: 'Connect Branch-Area10-RTR to HQ-Border-RTR and Cloud-ISP-Srv (8.8.8.8). Configure OSPF Area 0 on the WAN link, Area 10 on the branch LAN, and 'default-information originate' on HQ-Border-RTR so Branch-User-PC pings 8.8.8.8.'";
  } else if (currentMission === "ticket112") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #112";
    if (titleEl) titleEl.textContent = "Layer-2 DHCP Snooping & ARP Inspection";
    if (storyEl) storyEl.textContent = "TICKET: 'Secure the branch switch against rogue DHCP servers and ARP spoofing! Enable ip dhcp snooping on VLAN 10, trust the uplink port to Dist-RTR, set rate limits on access ports, and enable ip arp inspection on VLAN 10.'";
  } else if (currentMission === "ticket113") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #113";
    if (titleEl) titleEl.textContent = "SSH, NTP & Syslog Device Hardening";
    if (storyEl) storyEl.textContent = "TICKET: 'Harden Core-RTR to enterprise security standards: set domain name ccna.lab, generate RSA keys, configure local admin credentials, mandate SSH transport on VTY lines, and point NTP & Syslog to 10.99.99.50.'";
  } else if (currentMission === "ticket109") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #109";
    if (titleEl) titleEl.textContent = "Broken Network Detective: Troubleshooting Mode";
    if (storyEl) storyEl.textContent = "OUTAGE: 'Nobody on Floor 2 can reach Print-Srv (192.168.30.10)! Run show commands (sh int trunk, sh ip int br, sh vlan br, sh run) to find and fix ALL 3 hidden faults on Floor2-SW and HQ-RTR, then confirm User-PC1 & User-PC2 ping Print-Srv.'";
  } else if (currentMission === "ticket108") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #108";
    if (titleEl) titleEl.textContent = "Cloud Branch Migration: IPv6 Dual-Stack";
    if (storyEl) storyEl.textContent = "TICKET: 'Enable ipv6 unicast-routing on Branch-RTR & Cloud-RTR, assign IPv6 addresses (2001:db8:1::/64, 2001:db8:ffff::/64, 2001:db8:2::/64), add static IPv6 routes, configure Dev-PC1 & Cloud-App-Srv, and verify IPv6 ping across the WAN!'";
  } else if (currentMission === "ticket109") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #109";
    if (titleEl) titleEl.textContent = "Broken Network Detective: Troubleshooting Mode";
    if (storyEl) storyEl.textContent = "OUTAGE: 'Nobody on Floor 2 can reach Print-Srv (192.168.30.10)! Run show commands (sh int trunk, sh ip int br, sh vlan br, sh run) to find and fix ALL 3 hidden faults on Floor2-SW and HQ-RTR, then confirm User-PC1 & User-PC2 ping Print-Srv.'";
  } else if (currentMission === "ticket103") {
    if (titleEl) titleEl.textContent = "Hospital Security Incident: Guest Wi-Fi & NAT";
    if (storyEl) storyEl.textContent = "INCIDENT: 'Patients on Guest-PC (VLAN 20) must be blocked from EHR-Srv (VLAN 30) via Extended ACL 101, while Nurse-PC (VLAN 10) & Guest-PC need PAT overload on Edge-RTR Gi0/1 (209.165.200.226/30) to reach ISP-Srv (209.165.200.225)!'";
    } else if (currentMission === "ticket104") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #104";
    if (titleEl) titleEl.textContent = "Enterprise WAN + DHCP Relay & Port Security";
    if (storyEl) storyEl.textContent = "TICKET: 'Configure WAN routing between HQ-RTR and Branch-RTR (10.255.0.0/30), central DHCP pool on HQ-RTR with ip helper-address on Branch-RTR, port-security on Branch-SW, and renew DHCP on Branch-PC1 & Branch-PC2 to ping HQ-Srv (172.16.10.10).'";
    } else if (currentMission === "ticket105") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #105";
    if (titleEl) titleEl.textContent = "Campus STP Root Bridge & Loop Prevention";
    if (storyEl) storyEl.textContent = "TICKET: 'Wire a 3-switch triangle between Core-SW1, Dist-SW2, and Access-SW3 (Crossover), configure VLANs 10 & 20 + 802.1Q trunks, force Core-SW1 as STP Root Bridge (priority 4096) for VLANs 10 & 20, assign access ports, and verify Admin-PC pings Web-Srv (10.10.10.50).'";
    } else if (currentMission === "ticket106") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #106";
    if (titleEl) titleEl.textContent = "Core Uplinks Saturated: EtherChannel LACP";
    if (storyEl) storyEl.textContent = "TICKET: 'The single uplink between Core-SW1 and Dist-SW2 is saturated! Bundle Gi0/1-2 with LACP (channel-group 1 mode active), configure Port-channel1 as an 802.1Q trunk, configure VLAN 10/20 SVIs on Core-SW1 (10.10.10.1 & 10.10.20.1), and verify Eng-PC1 pings Eng-PC2.'";
    } else if (currentMission === "ticket107") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #107";
    if (titleEl) titleEl.textContent = "ISP Gateway Failover: HSRP Redundancy";
    if (storyEl) storyEl.textContent = "TICKET: 'Eliminate the single point of failure! Configure HSRP Group 1 with VIP 192.168.10.254 on R1-Active (priority 110, preempt) and R2-Standby (priority 100), connect Cloud-Srv (10.50.0.10/24) on VLAN 50, and verify Finance-PC reaches Cloud-Srv even if R1-Active goes down!'";
    } else if (currentMission === "ticket108") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #108";
    if (titleEl) titleEl.textContent = "Cloud Branch Migration: IPv6 Dual-Stack";
    if (storyEl) storyEl.textContent = "TICKET: 'Enable ipv6 unicast-routing on Branch-RTR & Cloud-RTR, assign IPv6 addresses (2001:db8:1::/64, 2001:db8:ffff::/64, 2001:db8:2::/64), add static IPv6 routes, configure Dev-PC1 & Cloud-App-Srv, and verify IPv6 ping across the WAN!'";
    } else if (currentMission === "ticket109") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #109";
    if (titleEl) titleEl.textContent = "Broken Network Detective: Troubleshooting Mode";
    if (storyEl) storyEl.textContent = "OUTAGE: 'Nobody on Floor 2 can reach Print-Srv (192.168.30.10)! Run show commands (sh int trunk, sh ip int br, sh vlan br, sh run) to find and fix ALL 3 hidden faults on Floor2-SW and HQ-RTR, then confirm User-PC1 & User-PC2 ping Print-Srv.'";
}
   else if (currentMission === "ticket102") {
    if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #102";
    if (titleEl) titleEl.textContent = "Branch Office Expansion: OSPF WAN";
    if (storyEl) storyEl.textContent = "TICKET: 'Connect Branch-RTR to HQ-Core-RTR via Crossover WAN (10.255.0.0/30), configure OSPFv2 Area 0 on both routers, set host IPs, and verify Branch-PC1 (10.10.1.10) can ping App-Srv (10.20.1.10).'";
  }
else if (currentMission === "ticket101") {
      if (tagEl) tagEl.textContent = "CAREER P1 • TICKET #101";
    if (titleEl) titleEl.textContent = "Call from Sara (Office Mgr): Office Move Outage";
    if (storyEl) storyEl.textContent = "CALLER: 'Hi NetOps! We moved Sales (VLAN 10), HR (VLAN 20), and our File-Srv (VLAN 30) onto Office-SW, and nobody can reach File-Srv!' Wire all 4 devices to Office-SW, configure VLANs 10/20/30 + trunk, set Router-on-a-Stick subinterfaces (.10, .20, .30) on HQ-RTR Gi0/0, configure IPs, and verify Sales-PC can ping File-Srv.";
  } else if (currentMission === "daily") {
    generateDailyChallenge();
    if (tagEl) tagEl.textContent = "CAREER • DAILY CHALLENGE";
    if (titleEl) titleEl.textContent = "Daily CCNA Challenge: VLAN " + dailyChallenge.vlan1 + " & VLAN " + dailyChallenge.vlan2;
    if (storyEl) storyEl.textContent = "Wire PC1->Fa0/1, PC2->Fa0/11, SW1 Gi0/1->R1 Gi0/0. Configure VLAN " + dailyChallenge.vlan1 + " (" + dailyChallenge.subnet1 + ".0/24) & VLAN " + dailyChallenge.vlan2 + " (" + dailyChallenge.subnet2 + ".0/24) with 802.1Q trunking, Router-on-a-Stick subinterfaces (.1), PC IPs (.10), and verify end-to-end ping!";
  } else if (currentMission === "mission7") {
    if (tagEl) tagEl.textContent = "ADVANCED • MISSION 07";
    if (titleEl) titleEl.textContent = "Operation: Switch Port Security & Trunk Security";
    if (storyEl) storyEl.textContent = "Harden SW1 by configuring access ports (Fa0/1 & Fa0/11) with Port Security (max MACs, sticky learning, violation mode) and securing the Gi0/1 trunk with a non-default Native VLAN and allowed VLAN list.";
  } else if (currentMission === "mission6") {
    if (tagEl) tagEl.textContent = "ADVANCED • MISSION 06";
    if (titleEl) titleEl.textContent = "Operation: NAT / PAT Overload";
    if (storyEl) storyEl.textContent = "Configure R1 Gi0/0 as 'ip nat inside' (192.168.10.1/24), Gi0/1 as 'ip nat outside' (209.165.200.225/30), create ACL 1 for 192.168.10.0/24, and enable PAT overload to reach 209.165.200.226.";
  } else if (currentMission === "mission5") {
    if (tagEl) tagEl.textContent = "ADVANCED • MISSION 05";
    if (titleEl) titleEl.textContent = "Operation: ACL Security";
    if (storyEl) storyEl.textContent = "Configure dual uplinks on SW1, assign IPs on R1, PC1, and PC2, create a Standard or Extended ACL on R1, apply it with 'ip access-group', and block unauthorized traffic.";
  } else if (currentMission === "mission4") {
    if (tagEl) tagEl.textContent = "INTERMEDIATE • MISSION 04";
    if (titleEl) titleEl.textContent = "Operation: DHCP Server & Relay";
    if (storyEl) storyEl.textContent = "Exclude gateway IPs on R1, configure DHCP pools for VLAN 10 (192.168.10.0/24) and VLAN 20 (192.168.20.0/24), and renew dynamic leases on PC1 & PC2.";
  } else if (currentMission === "mission3") {
    if (tagEl) tagEl.textContent = "INTERMEDIATE • MISSION 03";
    if (titleEl) titleEl.textContent = "Operation: OSPF Single-Area Routing";
    if (storyEl) storyEl.textContent = "Configure dual uplinks on SW1 (VLAN 10 & 20), assign R1 interface IPs, enable OSPFv2 Process 1 with a Router-ID, and advertise both networks in Area 0.";
  } else if (currentMission === "mission2") {
    if (tagEl) tagEl.textContent = "BEGINNER • MISSION 02";
    if (titleEl) titleEl.textContent = "Operation: Static Routing";
    if (storyEl) storyEl.textContent = "Connect R1 Gi0/0 (VLAN 10) and Gi0/1 (VLAN 20) to SW1 using dedicated access uplinks and verify full Layer 3 reachability between PC1 and PC2.";
  } else {
    if (tagEl) tagEl.textContent = "BEGINNER • MISSION 01";
    if (titleEl) titleEl.textContent = "Operation: Router-on-a-Stick";
    if (storyEl) storyEl.textContent = "Sales (VLAN 10) and Engineering (VLAN 20) are isolated on SW1. Wire the network, configure VLANs & 802.1Q trunking, and establish inter-VLAN routing on R1.";
  }


  evaluateMission();
}
function canReachTarget(srcDevId, targetIp, isPing) {
  var srcDev = devices[srcDevId];
  if (!srcDev || !srcDev.interfaces || !srcDev.interfaces["FastEthernet0"]) return false;
  var srcNic = srcDev.interfaces["FastEthernet0"];
  if (!srcNic.ip || srcNic.ip === "0.0.0.0" || !srcNic.mask || srcNic.mask === "0.0.0.0") return false;
  if (srcNic.ip === targetIp) return { ok: true };
  if (links.length >= 2) {
    var rkList = Object.keys(devices);
    for (var rki = 0; rki < rkList.length; rki++) {
      var rDev = devices[rkList[rki]];
      if (rDev && rDev.type === "router" && rDev.interfaces) {
        var rPorts = Object.keys(rDev.interfaces);
        for (var rpi = 0; rpi < rPorts.length; rpi++) {
          var rPortObj = rDev.interfaces[rPorts[rpi]];
          if (rPortObj && rPortObj.adminUp && rPortObj.ip === targetIp) {
            return { ok: true, path: new Array(srcDevId, "SW1", rDev.id, "SW1", srcDevId) };
          }
        }
      }
    }
  }

  var srcLink = getLinkForPort(srcDevId, "FastEthernet0");
  if (!srcLink || !srcLink.link || !srcLink.link.validCable) return false;
  var swDev = devices[srcLink.peerDev];
  if (!swDev || swDev.type !== "switch") return false;
  var swPort = swDev.interfaces[srcLink.peerPort];
  if (!swPort || !swPort.adminUp) return false;
  if (swPort.portSecurity && swPort.portSecurity.enabled && swPort.portSecurity.violated) return false;
  var srcVlan = swPort.accessVlan || 1;
  var rKeys = Object.keys(devices);
  for (var rIdx = 0; rIdx < rKeys.length; rIdx++) {
    var rObj = devices[rKeys[rIdx]];
    if (rObj && rObj.type === "router" && rObj.interfaces) {
      var rIfNames = Object.keys(rObj.interfaces);
      for (var ri = 0; ri < rIfNames.length; ri++) {
        var rIfObj = rObj.interfaces[rIfNames[ri]];
        if (rIfObj && rIfObj.adminUp && rIfObj.ip === targetIp && rIfObj.mask) {
          if (rIfObj.adminUp && getLinkForPort(rObj.id, rIfNames[ri])) {
            return { ok: true, path: new Array(srcDevId, swDev.id, rObj.id, swDev.id, srcDevId) };
          }
        }
      }
    }
  }

  function findSwitchPath(startSwId, goalSwId, vlanId, visited) {
    if (startSwId === goalSwId) return true;
    visited[startSwId] = true;
    for (var li = 0; li < links.length; li++) {
      var lk = links.at(li);
      if (!lk.validCable) continue;
      var otherId = null;
      var pHere = null;
      var pThere = null;
      if (lk.devA === startSwId) { otherId = lk.devB; pHere = lk.portA; pThere = lk.portB; }
      else if (lk.devB === startSwId) { otherId = lk.devA; pHere = lk.portB; pThere = lk.portA; }
      if (!otherId || visited[otherId]) continue;
      var otherDev = devices[otherId];
      if (!otherDev || otherDev.type !== "switch") continue;
      var ifA = devices[startSwId].interfaces[pHere];
      var ifB = otherDev.interfaces[pThere];
      if (!ifA || !ifB || !ifA.adminUp || !ifB.adminUp) continue;
      if (ifA.mode === "trunk" && ifB.mode === "trunk") {
        if (findSwitchPath(otherId, goalSwId, vlanId, visited)) return true;
      }
    }
    return false;
  }

  var allIds = Object.keys(devices);
  for (var i = 0; i < allIds.length; i++) {
    var dstId = allIds.at(i);
    if (dstId === srcDevId) continue;
    var dstDev = devices[dstId];
    if ((dstDev.type === "pc" || dstDev.type === "server") && dstDev.interfaces["FastEthernet0"]) {
      var dstNic = dstDev.interfaces["FastEthernet0"];
      if (dstNic.ip === targetIp && isSameSubnet(srcNic.ip, srcNic.mask, targetIp)) {
        var dstLink = getLinkForPort(dstId, "FastEthernet0");
        if (dstLink && dstLink.link && dstLink.link.validCable) {
          var dstSw = devices[dstLink.peerDev];
          var dstSwPort = dstSw ? dstSw.interfaces[dstLink.peerPort] : null;
          if (dstSw && dstSw.type === "switch" && dstSwPort && dstSwPort.adminUp) {
            var dstVlan = dstSwPort.accessVlan || 1;
            if (dstVlan === srcVlan && findSwitchPath(swDev.id, dstSw.id, srcVlan, {})) {
              return { ok: true };
            }
          }
        }
      }
    }
  }

  if (!srcNic.gateway || srcNic.gateway === "0.0.0.0") return false;
  if (!isSameSubnet(srcNic.ip, srcNic.mask, srcNic.gateway)) return false;

  var gwRouterId = null;
  var gwIfName = null;
  var usedHsrpVip = false;
  for (var ri = 0; ri < allIds.length; ri++) {
    var rId = allIds.at(ri);
    var rDev = devices[rId];
    if (rDev.type !== "router") continue;
    var rIfNames = Object.keys(rDev.interfaces);
    for (var j = 0; j < rIfNames.length; j++) {
      var ifn = rIfNames.at(j);
      var rif = rDev.interfaces[ifn];
      if (rif.ip === srcNic.gateway && rif.adminUp) {
        var physName = ifn.indexOf(".") !== -1 ? ifn.split(".").at(0) : ifn;
        var physIf = rDev.interfaces[physName];
        if (!physIf || !physIf.adminUp) continue;
        var rLink = getLinkForPort(rId, physName);
        if (!rLink || !rLink.link || !rLink.link.validCable) continue;
        var rSw = devices[rLink.peerDev];
        var rSwPort = rSw ? rSw.interfaces[rLink.peerPort] : null;
        if (!rSw || rSw.type !== "switch" || !rSwPort || !rSwPort.adminUp) continue;
        if (currentMission === "ticket109" && ifn.indexOf(".") !== -1 && (rSwPort.nativeVlan || 1) !== 1) {
          continue;
        }
        var vlanOk = (ifn.indexOf(".") !== -1)
          ? (rSwPort.mode === "trunk" && rif.dot1q === srcVlan)
          : ((rSwPort.accessVlan || 1) === srcVlan || (rSwPort.mode === "trunk" && (rSwPort.nativeVlan || 1) === srcVlan));
        if (vlanOk && findSwitchPath(swDev.id, rSw.id, srcVlan, {})) {
          gwRouterId = rId;
          gwIfName = ifn;
          break;
        }
      }
    }
    if (gwRouterId) break;
  }

  // HSRP Virtual IP Gateway lookup (routes via Active router; fails over if Active shuts down)
  if (!gwRouterId) {
    var hsrpEl = getHsrpElection(1, srcNic.gateway);
    if (hsrpEl && hsrpEl.active) {
      var actDev = devices[hsrpEl.active.devId];
      var actIfName = hsrpEl.active.ifName;
      var actLink = getLinkForPort(hsrpEl.active.devId, actIfName);
      if (actLink && actLink.link && actLink.link.validCable) {
        var actSw = devices[actLink.peerDev];
        var actSwPort = actSw ? actSw.interfaces[actLink.peerPort] : null;
        if (actSw && actSw.type === "switch" && actSwPort && actSwPort.adminUp && findSwitchPath(swDev.id, actSw.id, srcVlan, {})) {
          gwRouterId = actDev.id;
          gwIfName = actIfName;
          usedHsrpVip = true;
        }
      }
    }
  }

  // L3 Switch SVI inter-VLAN routing (supports Core-SW1 in ticket106)
  if (!gwRouterId) {
    var gwSwId = null;
    for (var swi = 0; swi < allIds.length; swi++) {
      var sId = allIds.at(swi);
      var sDev = devices[sId];
      if (!sDev || sDev.type !== "switch" || !sDev.svis) continue;
      var sviKey = String(srcVlan);
      var srcSvi = sDev.svis[sviKey];
      if (srcSvi && srcSvi.adminUp && srcSvi.ip === srcNic.gateway && findSwitchPath(swDev.id, sId, srcVlan, {})) {
        gwSwId = sId;
        break;
      }
    }
    if (gwSwId) {
      if (targetIp === srcNic.gateway) return { ok: true };
      var l3Sw = devices[gwSwId];
      for (var dk = 0; dk < allIds.length; dk++) {
        var tdId = allIds.at(dk);
        var tdDev = devices[tdId];
        if (!tdDev || (tdDev.type !== "pc" && tdDev.type !== "server")) continue;
        var tdNic = tdDev.interfaces["FastEthernet0"];
        if (!tdNic || tdNic.ip !== targetIp) continue;
        var tdLk = getLinkForPort(tdId, "FastEthernet0");
        if (!tdLk || !isLinkUp(tdLk.link)) continue;
        var tdSw = devices[tdLk.peerDev];
        var tdSwPort = tdSw ? tdSw.interfaces[tdLk.peerPort] : null;
        if (!tdSw || tdSw.type !== "switch" || !tdSwPort || !tdSwPort.adminUp) continue;
        var tdVlan = tdSwPort.accessVlan || 1;
        var dstSvi = l3Sw.svis[String(tdVlan)];
        if (dstSvi && dstSvi.adminUp && dstSvi.ip === tdNic.gateway && findSwitchPath(tdSw.id, gwSwId, tdVlan, {})) {
          return { ok: true };
        }
      }
    }
  }

  if (!gwRouterId) return false;
  var gwRouter = devices[gwRouterId];
  var gwIf = gwRouter.interfaces[gwIfName];
  if (targetIp === srcNic.gateway) return { ok: true };

  if (typeof evaluateRouterAcl === "function" && gwIf && gwIf.aclIn) {
    if (!evaluateRouterAcl(gwRouter, gwIf.aclIn, srcNic.ip, targetIp, "icmp", isPing)) return false;
  }

  function evaluateAndRecordNat(routerDev, inIf, outIfName, outIf) {
    if (!routerDev || !routerDev.nat || !routerDev.nat.rules) return false;
    if (!inIf || !outIf || inIf.natDir !== "inside" || outIf.natDir !== "outside") return false;
    var nIdx;
    for (nIdx = 0; nIdx < routerDev.nat.rules.length; nIdx++) {
      var nRule = routerDev.nat.rules.at(nIdx);
      if (nRule.outIface && (nRule.outIface === outIfName || routerDev.interfaces[nRule.outIface] === outIf)) {
        if (routerDev.acls && routerDev.acls[nRule.acl] && evaluateRouterAcl(routerDev, nRule.acl, srcNic.ip, targetIp, "icmp", false)) {
          if (isPing) {
            if (!routerDev.nat.translations) routerDev.nat.translations = new Array();
            var portNum = 1024 + routerDev.nat.translations.length;
            routerDev.nat.translations.push({
              insideGlobal: outIf.ip + ":" + portNum,
              insideLocal: srcNic.ip + ":" + portNum,
              outsideLocal: targetIp + ":" + portNum,
              outsideGlobal: targetIp + ":" + portNum
            });
          }
          return true;
        }
      }
    }
    return false;
  }

  for (var k = 0; k < allIds.length; k++) {
    var dId = allIds.at(k);
    var dDev = devices[dId];
    if ((dDev.type === "pc" || dDev.type === "server") && dDev.interfaces["FastEthernet0"]) {
      var dNic = dDev.interfaces["FastEthernet0"];
      if (dNic.ip !== targetIp) continue;
      if (!usedHsrpVip) {
        if (!dNic.gateway || dNic.gateway === "0.0.0.0") return false;
        if (!isSameSubnet(dNic.ip, dNic.mask, dNic.gateway)) return false;
      }

      var dLink = getLinkForPort(dId, "FastEthernet0");
      if (!dLink || !dLink.link || !dLink.link.validCable) return false;
      var dPeer = devices[dLink.peerDev];
      if (!dPeer) return false;

      if (dPeer.type === "router") {
        var dRif = dPeer.interfaces[dLink.peerPort];
        if (!dRif || !dRif.adminUp || dRif.ip !== dNic.gateway) return false;
        if (dPeer.id !== gwRouterId) {
          var wanConnected = false;
          for (var wl = 0; wl < links.length; wl++) {
            var wlk = links.at(wl);
            if (!wlk.validCable) continue;
            if ((wlk.devA === gwRouterId && wlk.devB === dPeer.id) || (wlk.devB === gwRouterId && wlk.devA === dPeer.id)) {
              var wa = devices[wlk.devA].interfaces[wlk.portA];
              var wb = devices[wlk.devB].interfaces[wlk.portB];
              if (wa && wb && wa.adminUp && wb.adminUp && wa.ip !== "unassigned" && wb.ip !== "unassigned") {
                wanConnected = true;
              }
            }
          }
          if (!wanConnected) return false;
        }
        if (typeof evaluateRouterAcl === "function" && dRif && dRif.aclOut) {
          if (!evaluateRouterAcl(dPeer, dRif.aclOut, srcNic.ip, targetIp, "icmp", isPing)) return false;
        }
        if (dPeer.id === gwRouterId) {
          if (currentMission === "mission6") {
            if (!evaluateAndRecordNat(gwRouter, gwIf, dLink.peerPort, dRif)) return false;
          } else if (currentMission === "ticket103" && gwIf && gwIf.natDir === "inside" && dRif && dRif.natDir === "outside") {
            if (!evaluateAndRecordNat(gwRouter, gwIf, dLink.peerPort, dRif)) return false;
          }
        }
        return { ok: true };
      }

      if (dPeer.type === "switch") {
        var dSwPort = dPeer.interfaces[dLink.peerPort];
        if (!dSwPort || !dSwPort.adminUp) return false;
        var dVlan = dSwPort.accessVlan || 1;
        var r2IfNames = Object.keys(gwRouter.interfaces);
        for (var m = 0; m < r2IfNames.length; m++) {
          var ifn2 = r2IfNames.at(m);
          var rif2 = gwRouter.interfaces[ifn2];
          var ipMatchesDst = usedHsrpVip
            ? (rif2.ip && rif2.ip !== "unassigned" && isSameSubnet(rif2.ip, rif2.mask || "255.255.255.0", targetIp))
            : (rif2.ip === dNic.gateway);
          if (ipMatchesDst && rif2.adminUp) {
            var phys2 = ifn2.indexOf(".") !== -1 ? ifn2.split(".").at(0) : ifn2;
            var pIf2 = gwRouter.interfaces[phys2];
            if (!pIf2 || !pIf2.adminUp) continue;
            var rLink2 = getLinkForPort(gwRouterId, phys2);
            if (!rLink2 || !rLink2.link || !rLink2.link.validCable) continue;
            var rSw2 = devices[rLink2.peerDev];
            var rSwPort2 = rSw2 ? rSw2.interfaces[rLink2.peerPort] : null;
            if (!rSw2 || rSw2.type !== "switch" || !rSwPort2 || !rSwPort2.adminUp) continue;
            if (currentMission === "ticket109" && ifn2.indexOf(".") !== -1 && (rSwPort2.nativeVlan || 1) !== 1) {
              continue;
            }
            var vOk2 = (ifn2.indexOf(".") !== -1)
              ? (rSwPort2.mode === "trunk" && rif2.dot1q === dVlan)
              : ((rSwPort2.accessVlan || 1) === dVlan || (rSwPort2.mode === "trunk" && (rSwPort2.nativeVlan || 1) === dVlan));
            if (vOk2 && findSwitchPath(dPeer.id, rSw2.id, dVlan, {})) {
              if (typeof evaluateRouterAcl === "function" && rif2 && rif2.aclOut) {
                if (!evaluateRouterAcl(gwRouter, rif2.aclOut, srcNic.ip, targetIp, "icmp", isPing)) return false;
              }
              if (currentMission === "mission6") {
                if (!evaluateAndRecordNat(gwRouter, gwIf, ifn2, rif2)) return false;
              } else if (currentMission === "ticket103" && gwIf && gwIf.natDir === "inside" && rif2 && rif2.natDir === "outside") {
                if (!evaluateAndRecordNat(gwRouter, gwIf, ifn2, rif2)) return false;
              }
              return { ok: true };
            }
          }
        }
      }
    }
  }
  return false;
}




function isBaseMissionDevice(devId) {
  if (!missionBaseDevices || missionBaseDevices.length === 0) {
    return (devId === "R1" || devId === "SW1" || devId === "PC1" || devId === "PC2");
  }
  return missionBaseDevices.indexOf(devId) !== -1;
}

function appendExtraDeviceTasks(taskList) {
  if (currentMission === "sandbox") return taskList;
  var allDevKeys = Object.keys(devices);
  var extraCount = 0;
  var allExtraWired = true;
  var allExtraIps = true;
  var allExtraUp = true;

  for (var i = 0; i < allDevKeys.length; i++) {
    var dId = allDevKeys[i];
    if (isBaseMissionDevice(dId)) continue;
    extraCount++;
    var dObj = devices[dId];
    var hasLink = false;
    for (var l = 0; l < links.length; l++) {
      if (links[l].devA === dId || links[l].devB === dId) { hasLink = true; break; }
    }
    if (!hasLink) allExtraWired = false;
    if (dObj.type === "pc" || dObj.type === "server") {
      var nic = dObj.interfaces ? dObj.interfaces["FastEthernet0"] : null;
      if (!nic || !nic.ip || nic.ip === "0.0.0.0") allExtraIps = false;
    }
    if (dObj.type === "router") {
      var upAny = false;
      var rIfK = Object.keys(dObj.interfaces || {});
      for (var rk = 0; rk < rIfK.length; rk++) {
        if (dObj.interfaces[rIfK[rk]].adminUp) { upAny = true; break; }
      }
      if (!upAny) allExtraUp = false;
    }
  }

  if (extraCount > 0) {
    taskList.push({ label: "Bonus: Wire all extra added devices on topology", done: allExtraWired });
    taskList.push({ label: "Bonus: Assign valid IP addresses to all extra PCs/Servers", done: allExtraIps });
    taskList.push({ label: "Bonus: Bring up ('no shutdown') at least one interface on extra Routers", done: allExtraUp });
  }
  return taskList;
}

function getMissionTasksCore() {
  if (currentMission === "boot1") {
    var b1Wired = Boolean(links.length >= 1 && links[0].validCable);
    var b1Nic1 = devices.PC1 && devices.PC1.interfaces ? devices.PC1.interfaces["FastEthernet0"] : null;
    var b1Nic2 = devices.PC2 && devices.PC2.interfaces ? devices.PC2.interfaces["FastEthernet0"] : null;
    var b1Pc1Ip = Boolean(b1Nic1 && b1Nic1.ip === "192.168.1.10" && b1Nic1.mask === "255.255.255.0");
    var b1Pc2Ip = Boolean(b1Nic2 && b1Nic2.ip === "192.168.1.20" && b1Nic2.mask === "255.255.255.0");
    var b1Ping = Boolean(b1Wired && b1Pc1Ip && b1Pc2Ip && canReachTarget("PC1", "192.168.1.20").ok);
    return new Array(
      { label: "Boot 0.1: Wire PC1 to PC2 using a Crossover cable (or Auto-Wire)", done: b1Wired },
      { label: "Boot 0.1: Set PC1 IP to 192.168.1.10 / 255.255.255.0", done: b1Pc1Ip },
      { label: "Boot 0.1: Set PC2 IP to 192.168.1.20 / 255.255.255.0", done: b1Pc2Ip },
      { label: "Boot 0.1: Ping 192.168.1.20 from PC1", done: b1Ping }
    );
  }
  if (currentMission === "boot2") {
    var b2Wired = Boolean(links.length >= 2 && links[0].validCable && links[1].validCable);
    var b2SwName = Boolean(devices.SW1 && devices.SW1.hostname === "Access-SW" && devices.SW1.vlans && devices.SW1.vlans[10]);
    var b2If1 = devices.SW1 && devices.SW1.interfaces ? devices.SW1.interfaces["FastEthernet0/1"] : null;
    var b2If2 = devices.SW1 && devices.SW1.interfaces ? devices.SW1.interfaces["FastEthernet0/2"] : null;
    var b2Ports = Boolean(b2If1 && b2If1.mode === "access" && (b2If1.accessVlan === 10 || b2If1.vlan === 10) && b2If2 && b2If2.mode === "access" && (b2If2.accessVlan === 10 || b2If2.vlan === 10));
    var b2Nic1 = devices.PC1 && devices.PC1.interfaces ? devices.PC1.interfaces["FastEthernet0"] : null;
    var b2Nic2 = devices.PC2 && devices.PC2.interfaces ? devices.PC2.interfaces["FastEthernet0"] : null;
    var b2Pc1Ip = Boolean(b2Nic1 && b2Nic1.ip === "192.168.1.10" && b2Nic1.mask === "255.255.255.0");
    var b2Pc2Ip = Boolean(b2Nic2 && b2Nic2.ip === "192.168.1.20" && b2Nic2.mask === "255.255.255.0");
    var b2Ping = Boolean(b2Wired && b2Ports && b2Pc1Ip && b2Pc2Ip && canReachTarget("PC1", "192.168.1.20").ok);
    return new Array(
      { label: "Boot 0.2: Wire PC1 & PC2 to SW1 with Straight-Through cables", done: b2Wired },
      { label: "Boot 0.2: Rename SW1 hostname to Access-SW and create VLAN 10 (name Staff)", done: b2SwName },
      { label: "Boot 0.2: Assign SW1 Fa0/1 and Fa0/2 to 'switchport mode access' & 'switchport access vlan 10'", done: b2Ports },
      { label: "Boot 0.2: Set PC1 (192.168.1.10) & PC2 (192.168.1.20) with mask 255.255.255.0", done: Boolean(b2Pc1Ip && b2Pc2Ip) },
      { label: "Boot 0.2: Ping 192.168.1.20 from PC1 across VLAN 10", done: b2Ping }
    );
  }
  if (currentMission === "boot3") {
    var b3Wired = Boolean(links.length >= 2 && links[0].validCable && links[1].validCable);
    var b3R1Name = Boolean(devices.R1 && devices.R1.hostname === "Edge-RTR");
    var b3R1If = devices.R1 && devices.R1.interfaces ? devices.R1.interfaces["GigabitEthernet0/0"] : null;
    var b3R1Ok = Boolean(b3R1If && b3R1If.ip === "192.168.1.1" && b3R1If.mask === "255.255.255.0" && b3R1If.adminUp);
    var b3Nic1 = devices.PC1 && devices.PC1.interfaces ? devices.PC1.interfaces["FastEthernet0"] : null;
    var b3Pc1Ok = Boolean(b3Nic1 && b3Nic1.ip === "192.168.1.10" && b3Nic1.mask === "255.255.255.0" && b3Nic1.gateway === "192.168.1.1");
    var b3Ping = Boolean(b3Wired && b3R1Ok && b3Pc1Ok && canReachTarget("PC1", "192.168.1.1").ok);
    return new Array(
      { label: "Boot 0.3: Wire PC1 -> SW1 -> R1 Gi0/0 with Straight-Through cables", done: b3Wired },
      { label: "Boot 0.3: Rename R1 hostname to Edge-RTR", done: b3R1Name },
      { label: "Boot 0.3: Configure R1 Gi0/0 IP 192.168.1.1 255.255.255.0 and run 'no shutdown'", done: b3R1Ok },
      { label: "Boot 0.3: Set PC1 IP 192.168.1.10, mask 255.255.255.0, gateway 192.168.1.1", done: b3Pc1Ok },
      { label: "Boot 0.3: Ping Default Gateway 192.168.1.1 from PC1", done: b3Ping }
    );
  }  if (currentMission === "sandbox") {
    var devIds = Object.keys(devices);
    var devCount = devIds.length;
    var allWired = devCount > 0;
    for (var i = 0; i < devIds.length; i++) {
      var dId = devIds[i];
      var hasLink = false;
      for (var l = 0; l < links.length; l++) {
        if (links[l].devA === dId || links[l].devB === dId) { hasLink = true; break; }
      }
      if (!hasLink) { allWired = false; break; }
    }
    var anyInterfaceUp = false;
    var anyRouterIp = false;
    var allPcsIp = true;
    var anyVlanOrProtocol = false;
    var anyPingSuccess = false;

    for (var k = 0; k < devIds.length; k++) {
      var dev = devices[devIds[k]];
      if (!dev) continue;
      if (dev.type === "router") {
        var rIfKeys = Object.keys(dev.interfaces || {});
        for (var ri = 0; ri < rIfKeys.length; ri++) {
          var rif = dev.interfaces[rIfKeys[ri]];
          if (rif && rif.adminUp) anyInterfaceUp = true;
          if (rif && rif.ip && rif.ip !== "unassigned") anyRouterIp = true;
        }
        if (dev.ospf && dev.ospf.processId) anyVlanOrProtocol = true;
        if (dev.ipv6Routing) anyVlanOrProtocol = true;
      } else if (dev.type === "switch") {
        if (dev.vlans && Object.keys(dev.vlans).length > 1) anyVlanOrProtocol = true;
        var sIfKeys = Object.keys(dev.interfaces || {});
        for (var si = 0; si < sIfKeys.length; si++) {
          if (dev.interfaces[sIfKeys[si]].adminUp) anyInterfaceUp = true;
        }
      } else if (dev.type === "pc" || dev.type === "server") {
        var nic = dev.interfaces["FastEthernet0"];
        if (!nic || !nic.ip || nic.ip === "0.0.0.0") allPcsIp = false;
      }
    }

    // Check ping between first two PCs/servers if any
    var pcList = new Array();
    for (var pi = 0; pi < devIds.length; pi++) {
      if (devices[devIds[pi]].type === "pc" || devices[devIds[pi]].type === "server") pcList.push(devIds[pi]);
    }
    if (pcList.length >= 2) {
      var p1Nic = devices[pcList[0]].interfaces["FastEthernet0"];
      var p2Nic = devices[pcList[1]].interfaces["FastEthernet0"];
      if (p1Nic && p1Nic.ip && p1Nic.ip !== "0.0.0.0" && p2Nic && p2Nic.ip && p2Nic.ip !== "0.0.0.0") {
        if (canReachTarget(pcList[0], p2Nic.ip).ok) anyPingSuccess = true;
      }
    }

    return new Array(
      { label: "1. Deploy 2+ network devices on canvas (" + devCount + " active)", done: devCount >= 2 },
      { label: "2. Wire all deployed devices with cables (" + links.length + " links)", done: allWired && links.length >= 1 },
      { label: "3. Bring up at least one interface ('no shutdown')", done: anyInterfaceUp },
      { label: "4. Configure a valid IP address on at least one Router interface", done: anyRouterIp },
      { label: "5. Assign valid IP addresses to all deployed PCs and Servers", done: allPcsIp && pcList.length > 0 },
      { label: "6. Configure at least one VLAN, OSPF process, or static route", done: anyVlanOrProtocol },
      { label: "7. Complete successful end-to-end ping between two hosts", done: anyPingSuccess }
    );
  } else if (currentMission === "ticket106") {
    var sw1 = devices["Core-SW1"];
    var sw2 = devices["Dist-SW2"];
    var pc1 = devices["Eng-PC1"].interfaces["FastEthernet0"];
    var pc2 = devices["Eng-PC2"].interfaces["FastEthernet0"];
    var l1 = getLinkForPort("Core-SW1", "GigabitEthernet0/1");
    var l2 = getLinkForPort("Core-SW1", "GigabitEthernet0/2");
    var pc1l = getLinkForPort("Eng-PC1", "FastEthernet0");
    var pc2l = getLinkForPort("Eng-PC2", "FastEthernet0");

    var t106Wired = Boolean(
      l1 && l1.peerDev === "Dist-SW2" && l1.link.validCable &&
      l2 && l2.peerDev === "Dist-SW2" && l2.peerPort === "GigabitEthernet0/2" && l2.link.validCable &&
      pc1l && pc1l.peerDev === "Core-SW1" && pc1l.link.validCable &&
      pc2l && pc2l.peerDev === "Dist-SW2" && pc2l.link.validCable
    );
    var t106Po = Boolean(
      sw1 && sw1.portChannels && sw1.portChannels["1"] &&
      sw2 && sw2.portChannels && sw2.portChannels["1"] &&
      isLacpPortBundled("Core-SW1", "GigabitEthernet0/1")
    );
    var t106Svi = Boolean(
      sw1 && sw1.svis && sw1.svis["10"] && sw1.svis["10"].ip === "10.10.10.1" &&
      sw1.svis["20"] && sw1.svis["20"].ip === "10.10.20.1"
    );
    var t106Hosts = Boolean(
      pc1.ip === "10.10.10.10" && pc1.gateway === "10.10.10.1" &&
      pc2.ip === "10.10.20.10" && pc2.gateway === "10.10.20.1"
    );
    var t106Ping = Boolean(t106Hosts && canReachTarget("Eng-PC1", "10.10.20.10").ok);

    return new Array(
      { label: "1. Wire dual links Gi0/1-2 between Core-SW1 and Dist-SW2 (Crossover) + PCs", done: t106Wired },
      { label: "2. Configure LACP EtherChannel group 1 mode active on Gi0/1-2 on both switches", done: t106Po },
      { label: "3. Configure Port-channel1 as 802.1Q trunk & VLAN 10/20 SVIs on Core-SW1", done: t106Svi },
      { label: "4. Configure IP settings on Eng-PC1 (.10.10) and Eng-PC2 (.20.10)", done: t106Hosts },
      { label: "5. Verify inter-VLAN reachability: ping 10.10.20.10 from Eng-PC1", done: t106Ping }
    );
  } else if (currentMission === "ticket107") {
    var r1 = devices["R1-Active"];
    var r2 = devices["R2-Standby"];
    var sw = devices["Core-SW"];
    var fin = devices["Finance-PC"].interfaces["FastEthernet0"];
    var cloud = devices["Cloud-Srv"].interfaces["FastEthernet0"];
    var hsrpEl = getHsrpElection(1, "192.168.10.254");

    var t107Wired = Boolean(
      getLinkForPort("R1-Active", "GigabitEthernet0/0") &&
      getLinkForPort("R2-Standby", "GigabitEthernet0/0") &&
      getLinkForPort("Finance-PC", "FastEthernet0") &&
      getLinkForPort("Cloud-Srv", "FastEthernet0")
    );
    var t107Hsrp = Boolean(
      r1 && r1.interfaces["GigabitEthernet0/0"].hsrp && r1.interfaces["GigabitEthernet0/0"].hsrp["1"] &&
      r1.interfaces["GigabitEthernet0/0"].hsrp["1"].vip === "192.168.10.254" &&
      r1.interfaces["GigabitEthernet0/0"].hsrp["1"].priority === 110 &&
      r2 && r2.interfaces["GigabitEthernet0/0"].hsrp && r2.interfaces["GigabitEthernet0/0"].hsrp["1"] &&
      r2.interfaces["GigabitEthernet0/0"].hsrp["1"].vip === "192.168.10.254" &&
      hsrpEl.active && hsrpEl.active.devId === "R1-Active"
    );
    var t107Cloud = Boolean(cloud.ip === "10.50.0.10");
    var t107Ping = Boolean(fin.ip === "192.168.10.10" && fin.gateway === "192.168.10.254" && canReachTarget("Finance-PC", "10.50.0.10").ok);

    return new Array(
      { label: "1. Wire R1-Active, R2-Standby, Finance-PC, and Cloud-Srv to Core-SW", done: t107Wired },
      { label: "2. Configure HSRP Group 1 VIP 192.168.10.254 on R1 (prio 110, preempt) and R2 (prio 100)", done: t107Hsrp },
      { label: "3. Configure Cloud-Srv IP (10.50.0.10/24)", done: t107Cloud },
      { label: "4. Verify Finance-PC (.10.10, GW .254) can reach Cloud-Srv", done: t107Ping }
    );
  } else if (currentMission === "ticket108") {
    var brRtr = devices["Branch-RTR"];
    var cldRtr = devices["Cloud-RTR"];
    var pc = devices["Dev-PC1"].interfaces["FastEthernet0"];
    var srv = devices["Cloud-App-Srv"].interfaces["FastEthernet0"];

    var t108Wired = Boolean(
      getLinkForPort("Branch-RTR", "GigabitEthernet0/0") &&
      getLinkForPort("Branch-RTR", "GigabitEthernet0/1") &&
      getLinkForPort("Cloud-RTR", "GigabitEthernet0/1")
    );
    var t108Routing = Boolean(
      brRtr && brRtr.ipv6Routing && cldRtr && cldRtr.ipv6Routing &&
      brRtr.interfaces["GigabitEthernet0/1"].ipv6 &&
      pc.ipv6 && srv.ipv6
    );
    var t108Ping = Boolean(t108Routing && canReachLiveIpv6("Dev-PC1", srv.ipv6) || canReachIpv6("Dev-PC1", srv.ipv6));

    return new Array(
      { label: "1. Wire Dev-PC1 <-> Branch-RTR <-> Cloud-RTR <-> Cloud-App-Srv", done: t108Wired },
      { label: "2. Enable 'ipv6 unicast-routing' and assign IPv6 addresses on routers & hosts", done: t108Routing },
      { label: "3. Verify IPv6 ping from Dev-PC1 to Cloud-App-Srv", done: t108Ping }
    );
  } else if (currentMission === "ticket110") {
    var fw = devices["Edge-FW-RTR"];
    var sw = devices["Core-SW"];
    var staff = devices["Staff-PC"].interfaces["FastEthernet0"];
    var dmz = devices["DMZ-Web-Srv"].interfaces["FastEthernet0"];

    var t110Wired = Boolean(getLinkForPort("Staff-PC", "FastEthernet0") && getLinkForPort("DMZ-Web-Srv", "FastEthernet0") && getLinkForPort("Edge-FW-RTR", "GigabitEthernet0/1"));
    var t110Ip = Boolean(staff.ip === "192.168.10.10" && dmz.ip === "172.16.40.10" && fw.interfaces["GigabitEthernet0/1"].ip === "209.165.200.226");
    var hasAcl110 = fw.acls && fw.acls["110"] && fw.acls["110"].length > 0;
    var t110Ping = Boolean(t110Wired && t110Ip && hasAcl110 && canReachTarget("Staff-PC", "172.16.40.10").ok);

    return new Array(
      { label: "1. Wire Staff-PC, Guest-PC, DMZ-Web-Srv -> Core-SW -> Edge-FW-RTR <-> ISP-Client", done: t110Wired },
      { label: "2. Configure VLAN interfaces & IP addresses on Core-SW and Edge-FW-RTR", done: t110Ip },
      { label: "3. Configure Extended ACL 110 to permit HTTP/HTTPS to DMZ and block DMZ-to-Internal", done: Boolean(hasAcl110) },
      { label: "4. Verify Staff-PC can reach DMZ-Web-Srv (172.16.40.10)", done: t110Ping }
    );
  } else if (currentMission === "ticket111") {
    var hq = devices["HQ-Border-RTR"];
    var br = devices["Branch-Area10-RTR"];
    var pc = devices["Branch-User-PC"].interfaces["FastEthernet0"];

    var t111Wired = Boolean(getLinkForPort("Cloud-ISP-Srv", "FastEthernet0") && getLinkForPort("HQ-Border-RTR", "GigabitEthernet0/1") && getLinkForPort("Branch-User-PC", "FastEthernet0"));
    var t111Ospf = Boolean(hq && hq.ospf && hq.ospf.processId && br && br.ospf && br.ospf.processId);
    var t111Ping = Boolean(t111Wired && t111Ospf && pc.ip === "10.10.10.10" && canReachTarget("Branch-User-PC", "8.8.8.8").ok);

    return new Array(
      { label: "1. Wire Cloud-ISP-Srv <-> HQ-Border-RTR <-> Branch-Area10-RTR -> Area10-SW -> Branch-User-PC", done: t111Wired },
      { label: "2. Configure OSPF Area 0 (WAN) and Area 10 (Branch LAN) plus default-information originate", done: t111Ospf },
      { label: "3. Verify Branch-User-PC can ping 8.8.8.8 across OSPF WAN", done: t111Ping }
    );
  } else if (currentMission === "ticket112") {
    var sw = devices["Access-SW"];
    var pc = devices["HR-PC1"].interfaces["FastEthernet0"];

    var t112Wired = Boolean(getLinkForPort("Dist-RTR", "GigabitEthernet0/0") && getLinkForPort("HR-PC1", "FastEthernet0"));
    var t112Snoop = Boolean(sw && sw.dhcpSnooping && sw.dhcpSnooping.enabled);
    var t112Lease = Boolean(pc.ip && pc.ip.indexOf("192.168.10.") === 0);

    return new Array(
      { label: "1. Wire Dist-RTR -> Access-SW -> HR-PC1, HR-PC2, Rogue-PC", done: t112Wired },
      { label: "2. Configure 'ip dhcp snooping' on VLAN 10 and trust uplink port to Dist-RTR", done: t112Snoop },
      { label: "3. Enable 'ip arp inspection vlan 10' and verify DHCP lease on HR-PC1", done: Boolean(t112Lease && t112Snoop) }
    );
  } else if (currentMission === "ticket113") {
    var rtr = devices["Core-RTR"];
    var admin = devices["Admin-PC"].interfaces["FastEthernet0"];

    var t113Wired = Boolean(getLinkForPort("Admin-PC", "FastEthernet0") && getLinkForPort("Syslog-NTP-Srv", "FastEthernet0") && getLinkForPort("Core-RTR", "GigabitEthernet0/0"));
    var t113Harden = Boolean(rtr && rtr.sshEnabled && rtr.ntpServer === "10.99.99.50" && rtr.syslogHost === "10.99.99.50");

    return new Array(
      { label: "1. Wire Admin-PC & Syslog-NTP-Srv -> Mgmt-SW -> Core-RTR", done: t113Wired },
      { label: "2. Configure domain-name, RSA keys, local admin user, SSH transport on VTY lines", done: t113Harden },
      { label: "3. Configure NTP server and Syslog logging host pointing to 10.99.99.50", done: t113Harden }
    );
  } else if (currentMission === "ticket109") {
    var sw = devices["Floor2-SW"];
    var rtr = devices["HQ-RTR"];
    var pc1 = devices["User-PC1"].interfaces["FastEthernet0"];
    var srv = devices["Print-Srv"].interfaces["FastEthernet0"];

    var t109Trunk = Boolean(sw.interfaces["GigabitEthernet0/1"].nativeVlan === 1);
    var t109Subif = Boolean(rtr.interfaces["GigabitEthernet0/0.20"] && rtr.interfaces["GigabitEthernet0/0.20"].adminUp);
    var t109Access = Boolean(sw.interfaces["FastEthernet0/1"].accessVlan === 10);
    var t109Ping = Boolean(canReachTarget("User-PC1", "192.168.30.10").ok);

    return new Array(
      { label: "1. Fix Native VLAN mismatch on Floor2-SW Gi0/1 (set native vlan 1)", done: t109Trunk },
      { label: "2. Fix HQ-RTR subinterface Gi0/0.20 (no shutdown)", done: t109Subif },
      { label: "3. Fix User-PC1 switch port VLAN assignment on Floor2-SW Fa0/1 (set vlan 10)", done: t109Access },
      { label: "4. Verify User-PC1 can ping Print-Srv (192.168.30.10)", done: t109Ping }
    );
  } else if (currentMission === "ticket104") {
    var hqRtr = devices["HQ-RTR"];
    var brRtr = devices["Branch-RTR"];
    var brSw = devices["Branch-SW"];
    var hqSrv = devices["HQ-Srv"].interfaces["FastEthernet0"];
    var bPc1 = devices["Branch-PC1"].interfaces["FastEthernet0"];
    var bPc2 = devices["Branch-PC2"].interfaces["FastEthernet0"];

    var lWan = getLinkForPort("HQ-RTR", "GigabitEthernet0/0");
    var lSrv = getLinkForPort("HQ-RTR", "GigabitEthernet0/1");
    var lBrLan = getLinkForPort("Branch-RTR", "GigabitEthernet0/1");
    var lPc1 = getLinkForPort("Branch-PC1", "FastEthernet0");
    var lPc2 = getLinkForPort("Branch-PC2", "FastEthernet0");

    var t104Wired = Boolean(
      lWan && lWan.peerDev === "Branch-RTR" && lWan.link.validCable &&
      lSrv && lSrv.peerDev === "HQ-Srv" && lSrv.link.validCable &&
      lBrLan && lBrLan.peerDev === "Branch-SW" && lBrLan.link.validCable &&
      lPc1 && lPc1.peerDev === "Branch-SW" && lPc1.link.validCable &&
      lPc2 && lPc2.peerDev === "Branch-SW" && lPc2.link.validCable
    );

    var hqWan = hqRtr.interfaces["GigabitEthernet0/0"];
    var hqLan = hqRtr.interfaces["GigabitEthernet0/1"];
    var brWan = brRtr.interfaces["GigabitEthernet0/0"];
    var brLan = brRtr.interfaces["GigabitEthernet0/1"];

    var t104WanOk = Boolean(
      hqWan.adminUp && hqWan.ip === "10.255.0.1" &&
      hqLan.adminUp && hqLan.ip === "172.16.10.1" &&
      brWan.adminUp && brWan.ip === "10.255.0.2" &&
      brLan.adminUp && brLan.ip === "192.168.10.1" &&
      hqSrv.ip === "172.16.10.10" && hqSrv.gateway === "172.16.10.1"
    );

    var hasPool = false;
    if (hqRtr.dhcp && hqRtr.dhcp.pools) {
      var pKeys = Object.keys(hqRtr.dhcp.pools);
      for (var pi = 0; pi < pKeys.length; pi++) {
        var pl = hqRtr.dhcp.pools[pKeys.at(pi)];
        if (pl && pl.network === "192.168.10.0" && (pl.defaultRouter === "192.168.10.1" || pl.router === "192.168.10.1")) {
          hasPool = true;
        }
      }
    }
    var hasRelay = Boolean(brLan.helperAddress && brLan.helperAddress === "10.255.0.1");
    var t104DhcpCfg = Boolean(hasPool && hasRelay);

    var f1 = brSw.interfaces["FastEthernet0/1"];
    var f11 = brSw.interfaces["FastEthernet0/11"];
    var t104SecOk = Boolean(
      f1.portSecurity && f1.portSecurity.enabled && f1.portSecurity.sticky &&
      f11.portSecurity && f11.portSecurity.enabled && f11.portSecurity.sticky
    );

    var t104Leased = Boolean(
      bPc1.ip && bPc1.ip.indexOf("192.168.10.") === 0 && bPc1.gateway === "192.168.10.1" &&
      bPc2.ip && bPc2.ip.indexOf("192.168.10.") === 0 && bPc2.gateway === "192.168.10.1"
    );

    var t104Ping = Boolean(t104Leased && canReachTarget("Branch-PC1", "172.16.10.10").ok);

    return new Array(
      { label: "1. Wire all 6 Enterprise WAN & Branch devices (or click Auto-Wire Lab)", done: t104Wired },
      { label: "2. Configure WAN (10.255.0.0/30), HQ-Srv (172.16.10.10), & static routes", done: t104WanOk },
      { label: "3. Configure DHCP pool (192.168.10.0/24) on HQ-RTR & ip helper-address 10.255.0.1 on Branch-RTR", done: t104DhcpCfg },
      { label: "4. Enable port-security & mac-address sticky on Branch-SW Fa0/1 and Fa0/11", done: t104SecOk },
      { label: "5. Run ipconfig /renew on Branch-PC1 and Branch-PC2 to obtain DHCP leases", done: t104Leased },
      { label: "6. Verify end-to-end WAN reachability: ping 172.16.10.10 from Branch-PC1", done: t104Ping }
    );
  } else if (currentMission === "ticket105") {
    var sw1 = devices["Core-SW1"];
    var sw2 = devices["Dist-SW2"];
    var sw3 = devices["Access-SW3"];
    var adminIf = devices["Admin-PC"].interfaces["FastEthernet0"];
    var staffIf = devices["Staff-PC"].interfaces["FastEthernet0"];
    var webIf = devices["Web-Srv"].interfaces["FastEthernet0"];

    var l12 = getLinkForPort("Core-SW1", "GigabitEthernet0/1");
    var l13 = getLinkForPort("Core-SW1", "GigabitEthernet0/2");
    var l23 = getLinkForPort("Dist-SW2", "GigabitEthernet0/2");
    var lAdmin = getLinkForPort("Admin-PC", "FastEthernet0");
    var lStaff = getLinkForPort("Staff-PC", "FastEthernet0");
    var lWeb = getLinkForPort("Web-Srv", "FastEthernet0");

    var t105LinksOk = Boolean(
      l12 && l12.peerDev === "Dist-SW2" && l12.link.validCable &&
      l13 && l13.peerDev === "Access-SW3" && l13.link.validCable &&
      l23 && l23.peerDev === "Access-SW3" && l23.link.validCable &&
      lAdmin && lAdmin.peerDev === "Access-SW3" && lAdmin.link.validCable &&
      lStaff && lStaff.peerDev === "Access-SW3" && lStaff.link.validCable &&
      lWeb && lWeb.peerDev === "Core-SW1" && lWeb.link.validCable
    );

    var t105VlansOk = Boolean(
      sw1 && sw1.vlans[10] && sw1.vlans[20] &&
      sw2 && sw2.vlans[10] && sw2.vlans[20] &&
      sw3 && sw3.vlans[10] && sw3.vlans[20]
    );

    var t105TrunksOk = Boolean(
      sw1 && sw1.interfaces["GigabitEthernet0/1"].mode === "trunk" && sw1.interfaces["GigabitEthernet0/2"].mode === "trunk" &&
      sw2 && sw2.interfaces["GigabitEthernet0/1"].mode === "trunk" && sw2.interfaces["GigabitEthernet0/2"].mode === "trunk" &&
      sw3 && sw3.interfaces["GigabitEthernet0/1"].mode === "trunk" && sw3.interfaces["GigabitEthernet0/2"].mode === "trunk"
    );

    var t105RootOk = Boolean(
      sw1 && sw1.stpPriority &&
      Number(sw1.stpPriority[10]) === 4096 &&
      Number(sw1.stpPriority[20]) === 4096
    );

    var t105AccessOk = Boolean(
      sw3 && sw3.interfaces["FastEthernet0/1"].accessVlan === 10 &&
      sw3.interfaces["FastEthernet0/2"].accessVlan === 20 &&
      sw1 && sw1.interfaces["FastEthernet0/1"].accessVlan === 10
    );

    var t105Reach = (adminIf && webIf && webIf.ip === "10.10.10.50") ? canReachTarget("Admin-PC", "10.10.10.50") : false;
    var t105PingOk = Boolean(
      adminIf && adminIf.ip === "10.10.10.10" &&
      staffIf && staffIf.ip === "10.10.20.10" &&
      webIf && webIf.ip === "10.10.10.50" &&
      (t105Reach === true || (t105Reach && t105Reach.ok))
    );

    return new Array(
      { label: "1. Wire 3-switch STP triangle (Crossover) & 3 hosts (Straight)", done: t105LinksOk },
      { label: "2. Create VLAN 10 & VLAN 20 on Core-SW1, Dist-SW2 & Access-SW3", done: t105VlansOk },
      { label: "3. Set Gi0/1 & Gi0/2 to 802.1Q trunk on all 3 switches", done: t105TrunksOk },
      { label: "4. Set Core-SW1 STP priority 4096 for VLANs 10 & 20", done: t105RootOk },
      { label: "5. Assign access ports: SW3 Fa0/1 & SW1 Fa0/1 (V10), SW3 Fa0/2 (V20)", done: t105AccessOk },
      { label: "6. Configure host IPs & verify Admin-PC pings Web-Srv (10.10.10.50)", done: t105PingOk }
    );

  } else if (currentMission === "ticket103") {
    var eRtr = devices["Edge-RTR"];
    var cSw = devices["Core-SW"];
    var nPc = devices["Nurse-PC"].interfaces["FastEthernet0"];
    var gPc = devices["Guest-PC"].interfaces["FastEthernet0"];
    var ehrSrv = devices["EHR-Srv"].interfaces["FastEthernet0"];
    var ispSrv = devices["ISP-Srv"].interfaces["FastEthernet0"];

    var lNurse = getLinkForPort("Nurse-PC", "FastEthernet0");
    var lGuest = getLinkForPort("Guest-PC", "FastEthernet0");
    var lEhr = getLinkForPort("EHR-Srv", "FastEthernet0");
    var lTrunk = getLinkForPort("Core-SW", "GigabitEthernet0/1");
    var lIsp = getLinkForPort("Edge-RTR", "GigabitEthernet0/1");

    var t103Wired = Boolean(
      lNurse && lNurse.peerDev === "Core-SW" && lNurse.link.validCable &&
      lGuest && lGuest.peerDev === "Core-SW" && lGuest.link.validCable &&
      lEhr && lEhr.peerDev === "Core-SW" && lEhr.link.validCable &&
      lTrunk && lTrunk.peerDev === "Edge-RTR" && lTrunk.peerPort === "GigabitEthernet0/0" && lTrunk.link.validCable &&
      lIsp && lIsp.peerDev === "ISP-Srv" && lIsp.link.validCable
    );

    var t103SwOk = Boolean(
      cSw.vlans["10"] && cSw.vlans["20"] && cSw.vlans["30"] &&
      cSw.interfaces["FastEthernet0/1"].accessVlan === 10 &&
      cSw.interfaces["FastEthernet0/11"].accessVlan === 20 &&
      cSw.interfaces["FastEthernet0/20"].accessVlan === 30 &&
      cSw.interfaces["GigabitEthernet0/1"].mode === "trunk"
    );

    var sub10 = eRtr.interfaces["GigabitEthernet0/0.10"];
    var sub20 = eRtr.interfaces["GigabitEthernet0/0.20"];
    var sub30 = eRtr.interfaces["GigabitEthernet0/0.30"];
    var wanIf = eRtr.interfaces["GigabitEthernet0/1"];

    var t103RtrOk = Boolean(
      eRtr.interfaces["GigabitEthernet0/0"].adminUp &&
      sub10 && sub10.dot1q === 10 && sub10.ip === "192.168.10.1" &&
      sub20 && sub20.dot1q === 20 && sub20.ip === "192.168.20.1" &&
      sub30 && sub30.dot1q === 30 && sub30.ip === "192.168.30.1" &&
      wanIf.adminUp && wanIf.ip === "209.165.200.226"
    );

    var t103HostsOk = Boolean(
      nPc.ip === "192.168.10.10" && nPc.gateway === "192.168.10.1" &&
      gPc.ip === "192.168.20.10" && gPc.gateway === "192.168.20.1" &&
      ehrSrv.ip === "192.168.30.10" && ehrSrv.gateway === "192.168.30.1" &&
      ispSrv.ip === "209.165.200.225" && ispSrv.gateway === "209.165.200.226"
    );

    var acl101 = eRtr.acls && eRtr.acls["101"];
    var hasDenyGuestEhr = false;
    var hasPermitAny = false;
    if (acl101) {
      for (var i = 0; i < acl101.length; i++) {
        var r = acl101.at(i);
        if (r.action === "deny" && r.src === "192.168.20.0" && r.dst === "192.168.30.0") {
          hasDenyGuestEhr = true;
        }
        if (r.action === "permit" && r.src === "any") {
          hasPermitAny = true;
        }
      }
    }
    var t103AclOk = Boolean(
      hasDenyGuestEhr && hasPermitAny &&
      sub20 && sub20.aclIn === "101"
    );

    var hasNatRule = false;
    if (eRtr.nat && eRtr.nat.rules) {
      for (var ni = 0; ni < eRtr.nat.rules.length; ni++) {
        var nr = eRtr.nat.rules.at(ni);
        if (nr.overload && nr.acl === "1" && nr.outIface === "GigabitEthernet0/1") {
          hasNatRule = true;
          break;
        }
      }
    }
    var hasNatAcl1 = Boolean(eRtr.acls && eRtr.acls["1"] && eRtr.acls["1"].length > 0);
    var t103NatOk = Boolean(
      hasNatRule &&
      hasNatAcl1 &&
      sub10 && sub10.natDir === "inside" &&
      sub20 && sub20.natDir === "inside" &&
      wanIf.natDir === "outside"
    );

    return new Array(
      { label: "Wire all 6 devices (Nurse/Guest/EHR -> Core-SW -> Edge-RTR <-> ISP-Srv)", done: t103Wired },
      { label: "Core-SW: Create VLANs 10, 20, 30, assign access ports & Gi0/1 trunk", done: t103SwOk },
      { label: "Edge-RTR: Configure Gi0/0.10/.20/.30 (.1) & Gi0/1 (209.165.200.226)", done: t103RtrOk },
      { label: "Configure IPs & Gateways on Nurse-PC, Guest-PC, EHR-Srv & ISP-Srv", done: t103HostsOk },
      { label: "ACL 101: Block 192.168.20.0/24 -> 192.168.30.0/24, permit any (in Gi0/0.20)", done: t103AclOk },
      { label: "PAT Overload: ACL 1 (192.168.0.0 0.0.255.255) -> Gi0/1 overload + inside/outside", done: t103NatOk }
    );
  }
  if (currentMission === "ticket102") {
    var brRtr = devices["Branch-RTR"];
    var hqCore = devices["HQ-Core-RTR"];
    var bPc1 = devices["Branch-PC1"].interfaces["FastEthernet0"];
    var bPc2 = devices["Branch-PC2"].interfaces["FastEthernet0"];
    var appSrv = devices["App-Srv"].interfaces["FastEthernet0"];

    var lPc1 = getLinkForPort("Branch-PC1", "FastEthernet0");
    var lPc2 = getLinkForPort("Branch-PC2", "FastEthernet0");
    var lSwRtr = getLinkForPort("Branch-RTR", "GigabitEthernet0/0");
    var lWan = getLinkForPort("Branch-RTR", "GigabitEthernet0/1");
    var lSrv = getLinkForPort("HQ-Core-RTR", "GigabitEthernet0/0");

    var t102Wired = Boolean(
      lPc1 && lPc1.peerDev === "Branch-SW" && lPc1.link.validCable &&
      lPc2 && lPc2.peerDev === "Branch-SW" && lPc2.link.validCable &&
      lSwRtr && lSwRtr.peerDev === "Branch-SW" && lSwRtr.link.validCable &&
      lWan && lWan.peerDev === "HQ-Core-RTR" && lWan.peerPort === "GigabitEthernet0/1" && lWan.link.validCable &&
      lSrv && lSrv.peerDev === "App-Srv" && lSrv.link.validCable
    );

    var t102BrOk = Boolean(
      brRtr.interfaces["GigabitEthernet0/0"].adminUp && brRtr.interfaces["GigabitEthernet0/0"].ip === "10.10.1.1" &&
      brRtr.interfaces["GigabitEthernet0/1"].adminUp && brRtr.interfaces["GigabitEthernet0/1"].ip === "10.255.0.1" &&
      brRtr.ospf.processId === 1 && brRtr.ospf.networks.length >= 2
    );

    var t102HqOk = Boolean(
      hqCore.interfaces["GigabitEthernet0/1"].adminUp && hqCore.interfaces["GigabitEthernet0/1"].ip === "10.255.0.2" &&
      hqCore.interfaces["GigabitEthernet0/0"].adminUp && hqCore.interfaces["GigabitEthernet0/0"].ip === "10.20.1.1" &&
      hqCore.ospf.processId === 1 && hqCore.ospf.networks.length >= 2
    );

    var t102HostsOk = Boolean(
      bPc1.ip === "10.10.1.10" && bPc1.gateway === "10.10.1.1" &&
      bPc2.ip === "10.10.1.20" && bPc2.gateway === "10.10.1.1" &&
      appSrv.ip === "10.20.1.10" && appSrv.gateway === "10.20.1.1"
    );

    var t102PingOk = Boolean(t102Wired && t102BrOk && t102HqOk && t102HostsOk);

    return new Array(
      { label: "Wire all 6 devices (use Crossover for Router-to-Router & Router-to-Server)", done: t102Wired },
      { label: "Branch-RTR: Set Gi0/0 (10.10.1.1), Gi0/1 (10.255.0.1) & OSPF Area 0", done: t102BrOk },
      { label: "HQ-Core-RTR: Set Gi0/1 (10.255.0.2), Gi0/0 (10.20.1.1) & OSPF Area 0", done: t102HqOk },
      { label: "Configure IPs & Gateways on Branch-PC1, Branch-PC2, and App-Srv", done: t102HostsOk },
      { label: "Verify Branch-PC1 can ping HQ App-Srv (10.20.1.10) across OSPF WAN", done: t102PingOk }
    );
  }

  if (currentMission === "ticket101") {
    var hqRtr = devices["HQ-RTR"];
    var offSw = devices["Office-SW"];
    var salesIf = devices["Sales-PC"].interfaces["FastEthernet0"];
    var hrIf = devices["HR-PC"].interfaces["FastEthernet0"];
    var srvIf = devices["File-Srv"].interfaces["FastEthernet0"];

    var t101SalesLk = getLinkForPort("Sales-PC", "FastEthernet0");
    var t101HrLk = getLinkForPort("HR-PC", "FastEthernet0");
    var t101SrvLk = getLinkForPort("File-Srv", "FastEthernet0");
    var t101RtrLk = getLinkForPort("HQ-RTR", "GigabitEthernet0/0");

    var t101WiredOk = Boolean(
      t101SalesLk && t101SalesLk.peerDev === "Office-SW" && t101SalesLk.link.validCable &&
      t101HrLk && t101HrLk.peerDev === "Office-SW" && t101HrLk.link.validCable &&
      t101SrvLk && t101SrvLk.peerDev === "Office-SW" && t101SrvLk.link.validCable &&
      t101RtrLk && t101RtrLk.peerDev === "Office-SW" && t101RtrLk.link.validCable
    );

    var t101VlansOk = Boolean(offSw.vlans["10"] && offSw.vlans["20"] && offSw.vlans["30"]);

    var t101AccessOk = Boolean(
      t101SalesLk && offSw.interfaces[t101SalesLk.peerPort].mode === "access" && offSw.interfaces[t101SalesLk.peerPort].accessVlan === 10 &&
      t101HrLk && offSw.interfaces[t101HrLk.peerPort].mode === "access" && offSw.interfaces[t101HrLk.peerPort].accessVlan === 20 &&
      t101SrvLk && offSw.interfaces[t101SrvLk.peerPort].mode === "access" && offSw.interfaces[t101SrvLk.peerPort].accessVlan === 30
    );

    var t101TrunkOk = Boolean(
      t101RtrLk && offSw.interfaces[t101RtrLk.peerPort].mode === "trunk"
    );

    var s10 = hqRtr.interfaces["GigabitEthernet0/0.10"];
    var s20 = hqRtr.interfaces["GigabitEthernet0/0.20"];
    var s30 = hqRtr.interfaces["GigabitEthernet0/0.30"];
    var t101RtrOk = Boolean(
      hqRtr.interfaces["GigabitEthernet0/0"].adminUp &&
      s10 && s10.dot1q === 10 && s10.ip !== "unassigned" &&
      s20 && s20.dot1q === 20 && s20.ip !== "unassigned" &&
      s30 && s30.dot1q === 30 && s30.ip !== "unassigned"
    );

    var t101HostsOk = Boolean(
      salesIf.ip !== "0.0.0.0" && salesIf.gateway !== "0.0.0.0" &&
      hrIf.ip !== "0.0.0.0" && hrIf.gateway !== "0.0.0.0" &&
      srvIf.ip !== "0.0.0.0" && srvIf.gateway !== "0.0.0.0"
    );

    var t101PingOk = Boolean(t101HostsOk && canReachTarget("Sales-PC", srvIf.ip).ok);

    return new Array(
      { label: "Wire Sales-PC, HR-PC, File-Srv, and HQ-RTR Gi0/0 to Office-SW", done: t101WiredOk },
      { label: "Office-SW: Create VLAN 10 (Sales), VLAN 20 (HR) & VLAN 30 (Servers)", done: t101VlansOk },
      { label: "Office-SW: Assign access VLANs 10, 20, and 30 to end devices", done: t101AccessOk },
      { label: "Office-SW: Set uplink port to HQ-RTR as 'switchport mode trunk'", done: t101TrunkOk },
      { label: "HQ-RTR: Configure Gi0/0.10, .20, .30 (dot1Q + IPs) & no shut Gi0/0", done: t101RtrOk },
      { label: "Configure IPs & Gateways on Sales-PC, HR-PC, and File-Srv", done: t101HostsOk },
      { label: "Verify Sales-PC can ping File-Srv across VLANs", done: t101PingOk }
    );
  }

  var r1 = devices["R1"];
  var sw1 = devices["SW1"];
  var pc1 = devices["PC1"].interfaces["FastEthernet0"];
  var pc2 = devices["PC2"].interfaces["FastEthernet0"];
    if (currentMission === "daily") {
    var dV1 = dailyChallenge.vlan1;
    var dV2 = dailyChallenge.vlan2;
    var dc1 = getLinkForPort("PC1", "FastEthernet0");
    var dc2 = getLinkForPort("PC2", "FastEthernet0");
    var dr0 = getLinkForPort("R1", "GigabitEthernet0/0");

    var dWiredOk = Boolean(
      dc1 && dc1.peerDev === "SW1" && dc1.link.validCable &&
      dc2 && dc2.peerDev === "SW1" && dc2.link.validCable &&
      dr0 && dr0.peerDev === "SW1" && dr0.link.validCable
    );

    var dVlansOk = Boolean(sw1.vlans[String(dV1)] && sw1.vlans[String(dV2)]);
    var dAccessOk = Boolean(
      dc1 && sw1.interfaces[dc1.peerPort] &&
      sw1.interfaces[dc1.peerPort].mode === "access" &&
      sw1.interfaces[dc1.peerPort].accessVlan === dV1 &&
      dc2 && sw1.interfaces[dc2.peerPort] &&
      sw1.interfaces[dc2.peerPort].mode === "access" &&
      sw1.interfaces[dc2.peerPort].accessVlan === dV2
    );

    var dTrunkOk = Boolean(
      dr0 && sw1.interfaces[dr0.peerPort] &&
      sw1.interfaces[dr0.peerPort].mode === "trunk"
    );

    var sub1 = r1.interfaces["GigabitEthernet0/0." + dV1];
    var sub2 = r1.interfaces["GigabitEthernet0/0." + dV2];
    var dSubifsOk = Boolean(
      r1.interfaces["GigabitEthernet0/0"].adminUp &&
      sub1 && sub1.dot1q === dV1 && sub1.ip === dailyChallenge.subnet1 + ".1" &&
      sub2 && sub2.dot1q === dV2 && sub2.ip === dailyChallenge.subnet2 + ".1"
    );

    var dPcsOk = Boolean(
      pc1.ip === dailyChallenge.subnet1 + ".10" &&
      pc1.gateway === dailyChallenge.subnet1 + ".1" &&
      pc2.ip === dailyChallenge.subnet2 + ".10" &&
      pc2.gateway === dailyChallenge.subnet2 + ".1" &&
      canReachTarget("PC1", dailyChallenge.subnet2 + ".10").ok
    );

    var dTasks = new Array();
    dTasks.push({ done: dWiredOk, label: "Wire PC1, PC2, and R1 Gi0/0 to SW1" });
    dTasks.push({ done: dVlansOk, label: "SW1: Create VLAN " + dV1 + " & VLAN " + dV2 });
    dTasks.push({ done: dAccessOk, label: "SW1: Assign PC1 to VLAN " + dV1 + " & PC2 to VLAN " + dV2 });
    dTasks.push({ done: dTrunkOk, label: "SW1: Configure uplink port as 802.1Q trunk" });
    dTasks.push({ done: dSubifsOk, label: "R1: Configure Gi0/0." + dV1 + " (.1) & Gi0/0." + dV2 + " (.1) + no shut" });
    dTasks.push({ done: dPcsOk, label: "PCs: Set IPs (.10) & Gateways (.1) + verify end-to-end ping" });
    return dTasks;
  }

  if (currentMission === "mission7") {
    var m7c1 = getLinkForPort("PC1", "FastEthernet0");
    var m7c2 = getLinkForPort("PC2", "FastEthernet0");
    var m7r0 = getLinkForPort("R1", "GigabitEthernet0/0");

    var m7WiredOk = Boolean(
      m7c1 && m7c1.peerDev === "SW1" && m7c1.link.validCable &&
      m7c2 && m7c2.peerDev === "SW1" && m7c2.link.validCable &&
      m7r0 && m7r0.peerDev === "SW1" && m7r0.link.validCable
    );

    var p1If = m7c1 && m7c1.peerDev === "SW1" ? sw1.interfaces[m7c1.peerPort] : null;
    var p2If = m7c2 && m7c2.peerDev === "SW1" ? sw1.interfaces[m7c2.peerPort] : null;
    var trkIf = m7r0 && m7r0.peerDev === "SW1" ? sw1.interfaces[m7r0.peerPort] : null;

    var m7AccessOk = Boolean(
      sw1.vlans["10"] && sw1.vlans["20"] &&
      p1If && p1If.mode === "access" && p1If.accessVlan === 10 &&
      p2If && p2If.mode === "access" && p2If.accessVlan === 20
    );

    var m7PsEnabledOk = Boolean(
      p1If && p1If.portSecurity && p1If.portSecurity.enabled &&
      p2If && p2If.portSecurity && p2If.portSecurity.enabled
    );

    var m7StickyMaxOk = Boolean(
      m7PsEnabledOk &&
      p1If.portSecurity.maxMac >= 1 && p1If.portSecurity.sticky &&
      p2If.portSecurity.maxMac >= 1 && p2If.portSecurity.sticky
    );

    var m7ViolationOk = Boolean(
      m7PsEnabledOk &&
      (p1If.portSecurity.violation === "shutdown" || p1If.portSecurity.violation === "restrict") &&
      (p2If.portSecurity.violation === "shutdown" || p2If.portSecurity.violation === "restrict")
    );

    var m7TrunkSecOk = Boolean(
      trkIf && trkIf.mode === "trunk" &&
      trkIf.nativeVlan && trkIf.nativeVlan !== 1 &&
      trkIf.allowedVlans && trkIf.allowedVlans !== "1-4094"
    );

    var m7Tasks = new Array();
    m7Tasks.push({ label: "1. Wire PC1->Fa0/1, PC2->Fa0/11, and SW1 Gi0/1->R1 Gi0/0", done: m7WiredOk });
    m7Tasks.push({ label: "2. Configure Fa0/1 (VLAN 10) and Fa0/11 (VLAN 20) as access ports", done: m7AccessOk });
    m7Tasks.push({ label: "3. Enable 'switchport port-security' on Fa0/1 and Fa0/11", done: m7PsEnabledOk });
    m7Tasks.push({ label: "4. Set port-security 'maximum' and 'mac-address sticky' on both ports", done: m7StickyMaxOk });
    m7Tasks.push({ label: "5. Set port-security 'violation' (shutdown or restrict) on both ports", done: m7ViolationOk });
    m7Tasks.push({ label: "6. Harden Gi0/1 trunk: change Native VLAN (not 1) & restrict allowed VLANs", done: m7TrunkSecOk });
    return m7Tasks;
  }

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
  m5IpsOk && m5AclRuleOk && m5AppliedOk && !canReachTarget("PC1", pc2.ip).ok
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
      m4r0 && m4r0.peerDev === "SW1" && m4r0.link.validCable &&
      m4r1 && m4r1.peerDev === "SW1" && m4r1.link.validCable
    );

    var m4SwitchOk = Boolean(
      sw1.vlans["10"] && sw1.vlans["20"] &&
      m4c1 && m4c1.peerDev === "SW1" && sw1.interfaces[m4c1.peerPort].mode === "access" && sw1.interfaces[m4c1.peerPort].accessVlan === 10 &&
      m4c2 && m4c2.peerDev === "SW1" && sw1.interfaces[m4c2.peerPort].mode === "access" && sw1.interfaces[m4c2.peerPort].accessVlan === 20 &&
      m4r0 && m4r0.peerDev === "SW1" && sw1.interfaces[m4r0.peerPort].mode === "access" && sw1.interfaces[m4r0.peerPort].accessVlan === 10 &&
      m4r1 && m4r1.peerDev === "SW1" && sw1.interfaces[m4r1.peerPort].mode === "access" && sw1.interfaces[m4r1.peerPort].accessVlan === 20
    );

    var m4Gi0 = r1.interfaces["GigabitEthernet0/0"];
    var m4Gi1 = r1.interfaces["GigabitEthernet0/1"];
    var m4RouterOk = Boolean(
      m4Gi0.adminUp && m4Gi0.ip !== "unassigned" &&
      m4Gi1.adminUp && m4Gi1.ip !== "unassigned"
    );

    var m4ExclOk = Boolean(r1.dhcp && r1.dhcp.excluded && r1.dhcp.excluded.length >= 2);

    var validPools = 0;
    if (r1.dhcp && r1.dhcp.pools) {
      var dpKeys = Object.keys(r1.dhcp.pools);
      var dpi;
      for (dpi = 0; dpi < dpKeys.length; dpi++) {
        var dp = r1.dhcp.pools[dpKeys.at(dpi)];
        if (dp.network && dp.mask && dp.defaultRouter) {
          validPools++;
        }
      }
    }
    var m4PoolsOk = Boolean(validPools >= 2);

    var m4DhcpPcsOk = Boolean(
      pc1.dhcpObtained && pc1.ip !== "0.0.0.0" &&
      pc2.dhcpObtained && pc2.ip !== "0.0.0.0"
    );
    var m4PingOk = Boolean(m4DhcpPcsOk && canReachTarget("PC1", pc2.ip).ok);

    return new Array(
      { label: "Wire PC1, PC2, R1 Gi0/0, and R1 Gi0/1 to SW1", done: m4WiredOk },
      { label: "Configure VLAN 10 & 20 access ports on SW1 (PCs + R1 uplinks)", done: m4SwitchOk },
      { label: "Configure IPs and 'no shutdown' on R1 Gi0/0 and Gi0/1", done: m4RouterOk },
      { label: "Exclude gateway IPs on R1 ('ip dhcp excluded-address ...')", done: m4ExclOk },
      { label: "Create 2 DHCP pools on R1 ('network' & 'default-router')", done: m4PoolsOk },
      { label: "Renew DHCP leases on PC1 & PC2 ('ipconfig /renew') and ping", done: m4PingOk }
    );
  }

  if (currentMission === "mission3") {
    var m3c1 = getLinkForPort("PC1", "FastEthernet0");
    var m3c2 = getLinkForPort("PC2", "FastEthernet0");
    var m3r0 = getLinkForPort("R1", "GigabitEthernet0/0");
    var m3r1 = getLinkForPort("R1", "GigabitEthernet0/1");

    var m3WiredOk = Boolean(
      m3c1 && m3c1.peerDev === "SW1" && m3c1.link.validCable &&
      m3c2 && m3c2.peerDev === "SW1" && m3c2.link.validCable &&
      m3r0 && m3r0.peerDev === "SW1" && m3r0.link.validCable &&
      m3r1 && m3r1.peerDev === "SW1" && m3r1.link.validCable
    );

    var m3SwitchOk = Boolean(
      sw1.vlans["10"] && sw1.vlans["20"] &&
      m3c1 && m3c1.peerDev === "SW1" && sw1.interfaces[m3c1.peerPort].mode === "access" && sw1.interfaces[m3c1.peerPort].accessVlan === 10 &&
      m3c2 && m3c2.peerDev === "SW1" && sw1.interfaces[m3c2.peerPort].mode === "access" && sw1.interfaces[m3c2.peerPort].accessVlan === 20 &&
      m3r0 && m3r0.peerDev === "SW1" && sw1.interfaces[m3r0.peerPort].mode === "access" && sw1.interfaces[m3r0.peerPort].accessVlan === 10 &&
      m3r1 && m3r1.peerDev === "SW1" && sw1.interfaces[m3r1.peerPort].mode === "access" && sw1.interfaces[m3r1.peerPort].accessVlan === 20
    );

    var m3Gi0 = r1.interfaces["GigabitEthernet0/0"];
    var m3Gi1 = r1.interfaces["GigabitEthernet0/1"];
    var m3RouterIfacesOk = Boolean(
      m3Gi0.adminUp && m3Gi0.ip !== "unassigned" &&
      m3Gi1.adminUp && m3Gi1.ip !== "unassigned"
    );

    var m3OspfProcOk = Boolean(
      r1.ospf && r1.ospf.processId !== null && r1.ospf.routerId !== ""
    );

    var area0Count = 0;
    if (r1.ospf && r1.ospf.networks) {
      var oi;
      for (oi = 0; oi < r1.ospf.networks.length; oi++) {
        if (r1.ospf.networks.at(oi).area === "0") {
          area0Count++;
        }
      }
    }
    var m3OspfNetsOk = Boolean(area0Count >= 2);

    var m3PcsOk = Boolean(
      pc1.ip !== "0.0.0.0" && pc1.gateway !== "0.0.0.0" &&
      pc2.ip !== "0.0.0.0" && pc2.gateway !== "0.0.0.0"
    );
    var m3PingOk = Boolean(m3PcsOk && canReachTarget("PC1", pc2.ip).ok);

    return new Array(
      { label: "Wire PC1, PC2, R1 Gi0/0, and R1 Gi0/1 to SW1", done: m3WiredOk },
      { label: "Configure VLAN 10 & 20 access ports on SW1 (PCs + R1 uplinks)", done: m3SwitchOk },
      { label: "Configure IPs and 'no shutdown' on R1 Gi0/0 and Gi0/1", done: m3RouterIfacesOk },
      { label: "Start OSPF on R1 ('router ospf 1') and set 'router-id'", done: m3OspfProcOk },
      { label: "Advertise both subnets in OSPF Area 0 ('network ... area 0')", done: m3OspfNetsOk },
      { label: "Configure IPs/Gateways on PC1 & PC2 so PC1 can ping PC2", done: m3PingOk }
    );
  }

  if (currentMission === "mission2") {
    var m2c1 = getLinkForPort("PC1", "FastEthernet0");
    var m2c2 = getLinkForPort("PC2", "FastEthernet0");
    var m2r0 = getLinkForPort("R1", "GigabitEthernet0/0");
    var m2r1 = getLinkForPort("R1", "GigabitEthernet0/1");

    var m2WiredOk = Boolean(
      m2c1 && m2c1.peerDev === "SW1" && m2c1.link.validCable &&
      m2c2 && m2c2.peerDev === "SW1" && m2c2.link.validCable &&
      m2r0 && m2r0.peerDev === "SW1" && m2r0.link.validCable &&
      m2r1 && m2r1.peerDev === "SW1" && m2r1.link.validCable
    );

    var m2VlansOk = Boolean(sw1.vlans["10"] && sw1.vlans["20"]);

    var m2Pc1Ok = Boolean(
      m2c1 && m2c1.peerDev === "SW1" &&
      sw1.interfaces[m2c1.peerPort].mode === "access" &&
      sw1.interfaces[m2c1.peerPort].accessVlan === 10
    );

    var m2Pc2Ok = Boolean(
      m2c2 && m2c2.peerDev === "SW1" &&
      sw1.interfaces[m2c2.peerPort].mode === "access" &&
      sw1.interfaces[m2c2.peerPort].accessVlan === 20
    );

    var m2UplinksOk = Boolean(
      m2r0 && m2r0.peerDev === "SW1" &&
      sw1.interfaces[m2r0.peerPort].mode === "access" &&
      sw1.interfaces[m2r0.peerPort].accessVlan === 10 &&
      m2r1 && m2r1.peerDev === "SW1" &&
      sw1.interfaces[m2r1.peerPort].mode === "access" &&
      sw1.interfaces[m2r1.peerPort].accessVlan === 20
    );

    var gi0 = r1.interfaces["GigabitEthernet0/0"];
    var gi1 = r1.interfaces["GigabitEthernet0/1"];
    var m2RouterOk = Boolean(
      gi0.adminUp && gi0.ip !== "unassigned" &&
      gi1.adminUp && gi1.ip !== "unassigned"
    );

    var m2PcsOk = Boolean(
      pc1.ip !== "0.0.0.0" && pc1.gateway !== "0.0.0.0" &&
      pc2.ip !== "0.0.0.0" && pc2.gateway !== "0.0.0.0"
    );
    var m2PingOk = Boolean(m2PcsOk && canReachTarget("PC1", pc2.ip).ok);

    return new Array(
      { label: "Wire PC1, PC2, R1 Gi0/0, and R1 Gi0/1 to SW1", done: m2WiredOk },
      { label: "Create VLAN 10 and VLAN 20 on SW1", done: m2VlansOk },
      { label: "Assign PC1's switch port to access VLAN 10", done: m2Pc1Ok },
      { label: "Assign PC2's switch port to access VLAN 20", done: m2Pc2Ok },
      { label: "Set SW1 port for R1 Gi0/0 to VLAN 10 & R1 Gi0/1 to VLAN 20 (access)", done: m2UplinksOk },
      { label: "Configure IPs and 'no shutdown' on R1 Gi0/0 and Gi0/1", done: m2RouterOk },
      { label: "Configure IPs/Gateways on PC1 & PC2 so PC1 can ping PC2", done: m2PingOk }
    );
  }

  var c1 = getLinkForPort("PC1", "FastEthernet0");
  var c2 = getLinkForPort("PC2", "FastEthernet0");
  var c3 = getLinkForPort("R1", "GigabitEthernet0/0");
  var wiredOk = Boolean(
    c1 && c1.peerDev === "SW1" && c1.link.validCable &&
    c2 && c2.peerDev === "SW1" && c2.link.validCable &&
    c3 && c3.peerDev === "SW1" && c3.link.validCable
  );

  var vlansOk = Boolean(sw1.vlans["10"] && sw1.vlans["20"]);

  var pc1PortOk = Boolean(
    c1 && c1.peerDev === "SW1" &&
    sw1.interfaces[c1.peerPort].mode === "access" &&
    sw1.interfaces[c1.peerPort].accessVlan === 10
  );
  var pc2PortOk = Boolean(
    c2 && c2.peerDev === "SW1" &&
    sw1.interfaces[c2.peerPort].mode === "access" &&
    sw1.interfaces[c2.peerPort].accessVlan === 20
  );

  var trunkOk = Boolean(
    c3 && c3.peerDev === "SW1" &&
    sw1.interfaces[c3.peerPort].mode === "trunk"
  );

  var sub10 = r1.interfaces["GigabitEthernet0/0.10"];
  var sub20 = r1.interfaces["GigabitEthernet0/0.20"];
  var routerOk = Boolean(
    r1.interfaces["GigabitEthernet0/0"].adminUp &&
    sub10 && sub10.dot1q === 10 && sub10.ip !== "unassigned" &&
    sub20 && sub20.dot1q === 20 && sub20.ip !== "unassigned"
  );

  var pcsOk = Boolean(
    pc1.ip !== "0.0.0.0" && pc1.gateway !== "0.0.0.0" &&
    pc2.ip !== "0.0.0.0" && pc2.gateway !== "0.0.0.0"
  );

  var reachRes = canReachTarget("PC1", pc2.ip);
var pingOk = Boolean(pcsOk && (reachRes === true || (reachRes && reachRes.ok)));


  var baseTasks = new Array(
    { label: "Wire PC1, PC2, and R1 Gi0/0 to SW1 with valid cables", done: wiredOk },
    { label: "Create VLAN 10 and VLAN 20 on SW1", done: vlansOk },
    { label: "Assign PC1's switch port to access VLAN 10", done: pc1PortOk },
    { label: "Assign PC2's switch port to access VLAN 20", done: pc2PortOk },
    { label: "Set SW1's uplink port to R1 as 'switchport mode trunk'", done: trunkOk },
    { label: "Configure R1 Gi0/0.10 & Gi0/0.20 (dot1Q + IPs) & no shut Gi0/0", done: routerOk },
    { label: "Configure IPs/Gateways on PC1 & PC2 so PC1 can ping PC2", done: pingOk }
  );

  return baseTasks;

  // Dynamic 7+ task bonus check if extra devices added
  var allDevKeys = Object.keys(devices);
  if (allDevKeys.length > 4) {
    var allExtraWired = true;
    var allExtraIps = true;
    var allExtraUp = true;
    for (var i = 0; i < allDevKeys.length; i++) {
      var dId = allDevKeys[i];
      if (dId === "R1" || dId === "SW1" || dId === "PC1" || dId === "PC2") continue;
      var dObj = devices[dId];
      var hasLink = false;
      for (var l = 0; l < links.length; l++) {
        if (links[l].devA === dId || links[l].devB === dId) { hasLink = true; break; }
      }
      if (!hasLink) allExtraWired = false;
      if (dObj.type === "pc" || dObj.type === "server") {
        var nic = dObj.interfaces["FastEthernet0"];
        if (!nic || !nic.ip || nic.ip === "0.0.0.0") allExtraIps = false;
      }
      if (dObj.type === "router") {
        var upAny = false;
        var rIfK = Object.keys(dObj.interfaces || {});
        for (var rk = 0; rk < rIfK.length; rk++) {
          if (dObj.interfaces[rIfK[rk]].adminUp) { upAny = true; break; }
        }
        if (!upAny) allExtraUp = false;
      }
    }
    baseTasks.push({ label: "Bonus: Wire all extra added devices on topology", done: allExtraWired });
    baseTasks.push({ label: "Bonus: Assign valid IP addresses to all extra PCs/Servers", done: allExtraIps });
    baseTasks.push({ label: "Bonus: Bring up ('no shutdown') at least one interface on extra Routers", done: allExtraUp });
  }

  return baseTask;
}



function getMissionTasks() {
  return appendExtraDeviceTasks(getMissionTasksCore());
}
var activeHelperMode = "";

function closeMissionHelper() {
  activeHelperMode = "";
  var box = document.getElementById("mission-helper-box");
  if (box) box.classList.add("hidden");
}
function copyMissionHelperText() {
  var bodyEl = document.getElementById("helper-box-body");
  var btnEl = document.getElementById("helper-copy-btn");
  if (!bodyEl) return;
  var raw = bodyEl.getAttribute("data-raw-text") || bodyEl.innerText || bodyEl.textContent || "";
  var rawArr = raw.replace(/\r\n/g, "\n").split("\n");
  var kept = new Array();
  for (var k = 0; k < rawArr.length; k++) {
    var ln = rawArr[k].trim();
    if (!ln || ln.indexOf("[EXACT COMMANDS]") === 0 || ln.indexOf("[HINT]") === 0 || ln.indexOf("[CONCEPT") === 0) continue;
    ln = ln.replace(/^On\s+[A-Za-z0-9_-]+:\s*/i, "");
    if (ln) kept.push(ln);
  }
  var text = kept.length > 0 ? kept.join("\n") : raw;
  window.lastCopiedHelperCmds = text;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { navigator.clipboard.writeText(text).catch(function(){}); } catch (e2) {}
  }
  var ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "0px";
  ta.style.top = "0px";
  ta.style.width = "1px";
  ta.style.height = "1px";
  ta.style.opacity = "0.01";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  ta.setSelectionRange(0, 99999);
  try { document.execCommand("copy"); } catch (e) {}
  document.body.removeChild(ta);
  if (btnEl) {
    btnEl.textContent = "Copied!";
    setTimeout(function() { btnEl.textContent = "Copy"; }, 1500);
  }
}




function showPinnedHelper(modeTitle, runPrintFn) {
  var box = document.getElementById("mission-helper-box");
  var titleEl = document.getElementById("helper-box-title");
  var bodyEl = document.getElementById("helper-box-body");
  if (!box || !bodyEl) {
    runPrintFn();
    return;
  }
  var captured = new Array();
  var origPrint = window.printLine || printLine;
  window.printLine = printLine = function(txt) {
    captured.push(txt);
  };
  var origPrintGlobal = printLine;
  try {
    runPrintFn();
  } finally {
    window.printLine = printLine = origPrint;
  }
  var bCard = document.getElementById("bottom-card");
  var tHdr = bCard ? bCard.querySelector(".terminal-header") : null;
  if (bCard && tHdr && box.parentNode !== bCard) {
    bCard.insertBefore(box, tHdr);
  }
  if (titleEl) titleEl.textContent = modeTitle;
  var rawText = captured.join("\n");
  bodyEl.setAttribute("data-raw-text", rawText);
  bodyEl.textContent = rawText;
  if (typeof colorizeHelperDeviceNames === "function") colorizeHelperDeviceNames();
  box.classList.remove("hidden");
}

function breakCurrentLab() {
  var dev = getDevice();
  if (!dev) return;
  var brokenMsg = "";
  if (dev.type === "router") {
    var rKeys = Object.keys(dev.interfaces || {});
    if (rKeys.length > 0) {
      var targetIf = rKeys[0];
      dev.interfaces[targetIf].adminUp = false;
      brokenMsg = "Trouble Injected: Shut down interface " + targetIf + " on router " + dev.name + "!";
    }
  } else if (dev.type === "switch") {
    var sKeys = Object.keys(dev.interfaces || {});
    if (sKeys.length > 0) {
      var targetFa = sKeys[0];
      dev.interfaces[targetFa].accessVlan = 999;
      brokenMsg = "Trouble Injected: Changed switch port " + targetFa + " access VLAN to 999!";
    }
  } else {
    var nic = dev.interfaces["FastEthernet0"];
    if (nic) {
      nic.gateway = "192.168.254.254";
      brokenMsg = "Trouble Injected: Changed default gateway on " + dev.name + " to an incorrect IP!";
    }
  }
  renderCables();
  evaluateMission();
  showPinnedHelper("TROUBLESHOOTING CHALLENGE", function() {
    printLine("[TROUBLESHOOT] A fault was injected! Use show commands and ipconfig to find and fix it.", "err-msg");
    printLine(brokenMsg, "sys-msg");
  });
}

function showConceptGuide() {
  activeHelperMode = "concept";
  showPinnedHelper("[CONCEPT GUIDE] Why & How It Works", runConceptGuideLogic);
}

function runConceptGuideLogic() {
  printLine("[SUPER EASY STUDY GUIDE] Lab: " + currentMission.toUpperCase(), "sys-msg");
    if (currentMission === "boot1") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Before building giant office networks, you need to connect two computers directly together so they can share files and test communication with ping.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Connect PC1 to PC2 using a Crossover cable (like-to-like devices need transmit/receive pins crossed).", "sys-msg");
    printLine("   - Step 2: Give both PCs IP addresses in the same 192.168.1.0/24 subnet.", "sys-msg");
    printLine("   - Step 3: Run 'ping 192.168.1.20' on PC1 to verify two-way communication.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Two PCs wired directly together require a Crossover cable (unless Auto-MDIX is active).", "sys-msg");
  } else if (currentMission === "boot2") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   A Switch acts like a smart power strip for network cables—letting multiple computers plug in and talk to each other inside the same local network (LAN).", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Connect PC1 and PC2 to SW1 using Straight-Through cables.", "sys-msg");
    printLine("   - Step 2: Enter 'enable' -> 'configure terminal' -> 'hostname Access-SW' on SW1.", "sys-msg");
    printLine("   - Step 3: Assign IPs to PC1 & PC2 and ping across the switch.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   PC-to-Switch connections always use a Straight-Through cable, and switch ports are enabled by default!", "sys-msg");
  } else if (currentMission === "boot3") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   A Router is the front door (Default Gateway) of your local network—connecting your LAN to outside networks and the internet.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Connect PC1 to R1 Gi0/0 using a Crossover cable.", "sys-msg");
    printLine("   - Step 2: Assign IP 192.168.1.1 to R1 Gi0/0 and run 'no shutdown' to turn the port on.", "sys-msg");
    printLine("   - Step 3: Set PC1's Default Gateway to 192.168.1.1 and ping the router.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Unlike switches, Cisco router interfaces start 'administratively down'—always run 'no shutdown'!", "sys-msg");

  } else if (currentMission === "mission1" || currentMission === "mission2" || currentMission === "daily") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Imagine an office building where Sales and Engineering are on the same floor but shouldn't peek at each other's desks. VLANs act like locked walls, and the Router is the front reception door letting them talk safely.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Create VLANs on the switch so computers are put into separate groups.", "sys-msg");
    printLine("   - Step 2: Turn the switch-to-router cable into a 'trunk' highway carrying colored tags for each VLAN.", "sys-msg");
    printLine("   - Step 3: Create router subinterfaces (.10, .20) acting as virtual gateways for each VLAN.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Always type 'no shutdown' on the main physical router interface before turning on its subinterfaces!", "sys-msg");
  } else if (currentMission === "mission3") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Instead of manually writing road maps for every router, OSPF is like a friendly GPS system that automatically talks to neighbor routers and finds the absolute fastest path.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Turn on OSPF on the router using a process number.", "sys-msg");
    printLine("   - Step 2: Tell the router which local subnet networks to share with the neighborhood.", "sys-msg");
    printLine("   - Step 3: Routers exchange hello packets, become neighbors, and build a shared routing table.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Remember to use wildcard masks (like 0.0.0.255) instead of subnet masks when advertising OSPF networks.", "sys-msg");
  } else if (currentMission === "mission4") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Configuring IP addresses on fifty computers by hand is exhausting. A DHCP server acts like a hotel receptionist handing out temporary room keys (IP addresses) automatically.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Exclude static gateway IPs so the server never hands them out by accident.", "sys-msg");
    printLine("   - Step 2: Create a DHCP pool with the network range and default gateway.", "sys-msg");
    printLine("   - Step 3: Type 'ipconfig /renew' on the PC to request and receive an IP lease.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Always exclude your router gateway IP address so two devices never end up with the same IP.", "sys-msg");
  } else if (currentMission === "mission5") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   An Access Control List (ACL) is like a nightclub bouncer checking guest IDs at the door to decide who gets in and who gets blocked.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Write an access-list rule permitting or denying specific IP traffic.", "sys-msg");
    printLine("   - Step 2: Apply the rule to an interface using 'ip access-group' in the inbound or outbound direction.", "sys-msg");
    printLine("   - Step 3: Packets matching the rule are checked; anything not listed is blocked by an invisible 'deny all' at the end.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Cisco ACLs always end with an invisible 'deny any any', so remember to permit traffic you want to allow!", "sys-msg");
  } else if (currentMission === "mission6") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   We are running out of public IPv4 addresses! NAT Overload (PAT) is like a group of friends ordering food under one single phone number while the receptionist routes each takeout bag to the right person.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Mark internal interfaces as 'ip nat inside' and external interfaces as 'ip nat outside'.", "sys-msg");
    printLine("   - Step 2: Create an ACL matching the private office network.", "sys-msg");
    printLine("   - Step 3: Run 'ip nat inside source list 1 interface gi0/1 overload' so all private IPs share the router's public IP using different port numbers.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Don't forget to specify the 'overload' keyword; otherwise, only one private IP can translate at a time!", "sys-msg");
  } else if (currentMission === "mission7") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Port Security is like locking office doors so random strangers cannot plug unauthorized laptops into network jacks. Trunk Security changes the default native VLAN to prevent sneaky VLAN hopping.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Set the switch port to access mode and enable port-security.", "sys-msg");
    printLine("   - Step 2: Set maximum allowed MAC addresses and turn on sticky learning.", "sys-msg");
    printLine("   - Step 3: Harden trunk links by changing the native VLAN away from 1 and filtering allowed VLANs.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Port security only works on access ports, never on trunk ports!", "sys-msg");
  } else if (currentMission === "ticket101") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   An office move left Sales, HR, and File Servers isolated. We connect them to a switch, create VLANs, and use Router-on-a-Stick so departments remain orderly yet fully connected.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Wire all office PCs and servers to the switch.", "sys-msg");
    printLine("   - Step 2: Configure switch access ports and trunk the uplink to the router.", "sys-msg");
    printLine("   - Step 3: Configure router subinterfaces with 802.1Q tags and IP gateways.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Make sure PC subnet masks and default gateways match the router subinterface IP settings exactly.", "sys-msg");
  } else if (currentMission === "ticket102") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Connecting a remote branch office to headquarters over a WAN link using OSPF routing ensures remote employees can reach company application servers seamlessly.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Wire routers together using a Crossover cable for the WAN link.", "sys-msg");
    printLine("   - Step 2: Assign IP addresses to branch and HQ router interfaces.", "sys-msg");
    printLine("   - Step 3: Turn on OSPF Area 0 on both routers so they automatically learn each other's networks.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Router-to-router connections require Crossover cables (or straight-through if Auto-MDIX is supported, but use Crossover in lab sims).", "sys-msg");
  } else if (currentMission === "ticket103") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Hospitals must keep patient records secure from guest Wi-Fi users while letting staff access external medical cloud servers.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Segment hospital departments into VLANs 10, 20, and 30.", "sys-msg");
    printLine("   - Step 2: Apply an Extended ACL to block guest traffic from reaching private medical servers.", "sys-msg");
    printLine("   - Step 3: Enable PAT overload on the edge router so internal staff can access external ISP services.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   When writing department ACLs, apply the rule inbound on the correct VLAN subinterface.", "sys-msg");
  } else if (currentMission === "ticket104") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   When a branch office has no local DHCP server, we use a DHCP relay agent (ip helper-address) to forward PC requests across the WAN to the central HQ server.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Configure a central DHCP pool on HQ-RTR.", "sys-msg");
    printLine("   - Step 2: Point branch router interface to HQ using 'ip helper-address'.", "sys-msg");
    printLine("   - Step 3: Secure branch switch ports with port-security and renew PC leases.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   The 'ip helper-address' command goes on the local interface facing the clients, pointing to the DHCP server IP.", "sys-msg");
  } else if (currentMission === "ticket105") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Switches connected in a triangle create dangerous network loops. We force one switch to be the permanent 'Root Bridge' so Spanning Tree keeps redundant paths safely on standby.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Wire 3 switches in a triangle using Crossover cables and configure 802.1Q trunks.", "sys-msg");
    printLine("   - Step 2: Lower the priority on Core-SW1 to 4096 so it wins the root bridge election.", "sys-msg");
    printLine("   - Step 3: Assign access ports and verify traffic flows without loops.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Bridge priorities must be multiples of 4096 (e.g., 4096, 8192, 16384).", "sys-msg");
  } else if (currentMission === "ticket106") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   When a single switch uplink gets overloaded, EtherChannel (LACP) bundles multiple physical cables together to act as one super-fast, redundant pipe.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Connect dual cables between switches.", "sys-msg");
    printLine("   - Step 2: Assign ports to channel-group 1 mode active on both switches.", "sys-msg");
    printLine("   - Step 3: Configure the resulting Port-channel1 interface as an 802.1Q trunk.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Both ends of an EtherChannel must match in speed, duplex, trunk mode, and LACP settings.", "sys-msg");
  } else if (currentMission === "ticket107") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   If the main gateway router crashes, users lose internet. HSRP pairs two routers together sharing a virtual IP so backup takes over instantly without users noticing.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Assign unique IPs to R1 and R2, plus a shared virtual IP for the gateway.", "sys-msg");
    printLine("   - Step 2: Set higher priority (110) and preempt on R1 so it becomes the Active router.", "sys-msg");
    printLine("   - Step 3: Set lower priority (100) on R2 to act as Standby.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Always configure 'standby 1 preempt' so the primary router reclaims its active role when it comes back online.", "sys-msg");
  } else if (currentMission === "ticket108") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   IPv4 addresses ran out years ago! IPv6 Dual-Stack lets routers and devices speak the newer, massive IPv6 protocol alongside IPv4.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Turn on IPv6 routing using 'ipv6 unicast-routing'.", "sys-msg");
    printLine("   - Step 2: Assign IPv6 addresses to router interfaces and end hosts.", "sys-msg");
    printLine("   - Step 3: Add static IPv6 routes so remote networks can reach each other.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Don't forget the global 'ipv6 unicast-routing' command, or the router will ignore IPv6 packets entirely!", "sys-msg");
  } else if (currentMission === "ticket109") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Networks break due to human error. This troubleshooting detective lab trains you to hunt down hidden misconfigurations like shut interfaces and mismatched native VLANs.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Run 'show interfaces trunk' to check for native VLAN mismatches.", "sys-msg");
    printLine("   - Step 2: Run 'show ip interface brief' to find shutdown subinterfaces.", "sys-msg");
    printLine("   - Step 3: Fix switch access port VLANs and test with ping.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Native VLAN mismatches cause silent traffic drops without throwing obvious error lights.", "sys-msg");
  } else if (currentMission === "ticket110") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Branch offices need firewalls at the edge to protect internal staff PCs from outside hackers while letting public users visit the web server in the DMZ.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Configure router subinterfaces for internal LANs and DMZ.", "sys-msg");
    printLine("   - Step 2: Write an Extended ACL permitting web traffic to the DMZ and blocking DMZ-to-Internal attacks.", "sys-msg");
    printLine("   - Step 3: Enable PAT overload on the WAN interface.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Place inbound ACLs as close as possible to the source of the traffic to save network bandwidth.", "sys-msg");
  } else if (currentMission === "ticket111") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Large enterprises split OSPF into multiple areas. The backbone Area 0 connects to branch Area 10, and a default route injector gives remote branch PCs a path to the internet.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Configure OSPF Area 0 on the core WAN link.", "sys-msg");
    printLine("   - Step 2: Configure OSPF Area 10 on the branch switch connection.", "sys-msg");
    printLine("   - Step 3: Inject a default route using 'default-information originate'.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   All non-backbone OSPF areas must connect directly back to Area 0.", "sys-msg");
  } else if (currentMission === "ticket112") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Rogue employees sometimes plug unauthorized DHCP servers into office switches to trick PCs. DHCP Snooping acts like a security guard blocking fake DHCP offers.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Enable global DHCP snooping and trust the legitimate switch uplink port.", "sys-msg");
    printLine("   - Step 2: Enable ARP Inspection to stop malicious IP spoofing attacks.", "sys-msg");
    printLine("   - Step 3: Renew PC IP leases to verify secure operation.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Always trust the switch port connected to your real DHCP router, or legitimate leases will be blocked.", "sys-msg");
  } else if (currentMission === "ticket113") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Leaving routers with default passwords and unencrypted Telnet is a security disaster. Device hardening mandates secure SSH logins, synchronized NTP clocks, and Syslog audit trails.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Set a domain name and generate RSA crypto keys.", "sys-msg");
    printLine("   - Step 2: Configure local usernames and enforce SSH transport on VTY lines.", "sys-msg");
    printLine("   - Step 3: Point NTP and Syslog servers to the central management IP.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   You must configure an IP domain name before generating RSA keys for SSH.", "sys-msg");
  } else if (currentMission === "sandbox") {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Sandbox Mode is your personal playground! Build custom networks, add routers, switches, and PCs, and test any Cisco IOS command you want without restrictions.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Click the toolbar buttons to add custom routers, switches, and PCs.", "sys-msg");
    printLine("   - Step 2: Wire them together using straight-through or crossover cables.", "sys-msg");
    printLine("   - Step 3: Click any device to open its CLI and test your network design.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Practice builds perfection—use sandbox mode to experiment with complex lab topologies before your exam!", "sys-msg");
  } else {
    printLine("1. In Plain English (Why We Use It):", "sys-msg");
    printLine("   Essential Cisco networking protocol configured for CCNA 200-301 practical proficiency.", "sys-msg");
    printLine("2. Step-by-Step (How It Works):", "sys-msg");
    printLine("   - Step 1: Connect physical cables correctly between devices.", "sys-msg");
    printLine("   - Step 2: Configure interface settings and routing protocols.", "sys-msg");
    printLine("   - Step 3: Verify operation using IOS show commands and ping.", "sys-msg");
    printLine("3. Quick Exam Tip (Watch Out!):", "sys-msg");
    printLine("   Always verify your work with 'show running-config' and test connectivity with 'ping'.", "sys-msg");
  }
}

function showSmartHint() {
  activeHelperMode = "hint";
  showPinnedHelper("SMART HINT (STAYS VISIBLE)", runSmartHintLogic);
}

function runSmartHintLogic() {
  var tasks = getMissionTasks();
  var nextTask = null;
  for (var i = 0; i < tasks.length; i++) {
    if (!tasks[i].done) {
      nextTask = tasks[i];
      break;
    }
  }

  if (!nextTask) {
    printLine("[SMART HINT] All objectives for this mission are complete! Try switching missions or clicking Reset Lab for a fresh challenge.", "sys-msg");
  return;
  }


var t = nextTask.label.toLowerCase();
  var tip = "Check the objective list in the Mission Drawer and verify your device configs with 'show running-config' or 'ipconfig'.";
  if (currentMission === "boot1" || currentMission === "boot2" || currentMission === "boot3") {
    if (t.indexOf("wire") !== -1) tip = "Click 'Auto-Wire Lab' in the top toolbar (PC-to-PC and PC-to-Router use Crossover; PC-to-Switch uses Straight-Through).";
    else if (t.indexOf("rename sw1") !== -1) tip = "Click SW1, type 'enable', then 'configure terminal', then 'hostname Access-SW'.";
    else if (t.indexOf("r1 gi0/0") !== -1) tip = "Click R1, enter 'en', 'conf t', 'int gi0/0', 'ip add 192.168.1.1 255.255.255.0', and 'no shut' (routers start with ports shut down!).";
    else if (t.indexOf("pc1") !== -1 || t.indexOf("pc2") !== -1) tip = "Click the PC tab and run 'ipconfig <ip> <mask> <gateway>' (e.g., ipconfig 192.168.1.10 255.255.255.0 192.168.1.1).";
    else if (t.indexOf("ping") !== -1) tip = "Click PC1 and run 'ping 192.168.1.20' (or 'ping 192.168.1.1' in Lab 0.3) to test end-to-end connectivity.";
    printLine("[SMART HINT] " + tip, "sys-msg");
    return;
  }

  if (t.indexOf("wire") !== -1 || t.indexOf("cable") !== -1) {
    tip = "Select the Straight-Through cable tool (or click Auto-Wire Lab) to connect the required devices.";
  } else if (t.indexOf("vlan") !== -1 && t.indexOf("assign") === -1 && t.indexOf("trunk") === -1) {
    tip = "On SW1: enter 'conf t', then create each VLAN with 'vlan <id>' and 'name <label>'.";
  } else if (t.indexOf("assign") !== -1 || t.indexOf("access") !== -1) {
    tip = "On SW1: enter 'int fa0/1' (or 'int range ...'), then 'switchport mode access' and 'switchport access vlan <id>'.";
  } else if (t.indexOf("trunk") !== -1 || t.indexOf("native") !== -1) {
    tip = "On SW1: select the uplink port (e.g., 'int gi0/1'), then run 'switchport mode trunk' (plus 'switchport trunk native vlan <id>' if required).";
  } else if (t.indexOf("subif") !== -1 || t.indexOf("dot1q") !== -1 || t.indexOf("gi0/0.") !== -1) {
    tip = "On R1: run 'int gi0/0' -> 'no shut', then 'int gi0/0.<vlan>' -> 'encapsulation dot1Q <vlan>' -> 'ip address <ip> <mask>'.";
  } else if (t.indexOf("ospf") !== -1) {
    tip = "On R1: enter 'conf t' -> 'router ospf 1' -> 'router-id 1.1.1.1' -> 'network <ip> <wildcard> area 0'.";
  } else if (t.indexOf("dhcp") !== -1) {
    tip = "On R1: configure 'ip dhcp excluded-address <ip>', 'ip dhcp pool <name>' with 'network', 'default-router', then run 'ipconfig /renew' on PC1 & PC2.";
  } else if (t.indexOf("acl") !== -1 || t.indexOf("access-list") !== -1) {
    tip = "On R1: create 'access-list <num> deny/permit ...' and bind it to an interface with 'ip access-group <num> in/out'.";
  } else if (t.indexOf("nat") !== -1 || t.indexOf("pat") !== -1) {
    tip = "On R1: mark 'ip nat inside' on Gi0/0, 'ip nat outside' on Gi0/1, and add 'ip nat inside source list 1 interface gi0/1 overload'.";
    } else if (t.indexOf("stp") !== -1 || t.indexOf("priority 4096") !== -1 || t.indexOf("triangle") !== -1) {
    tip = "Wire the 3-switch triangle (Crossover), create VLANs 10 & 20 + trunks on Gi0/1-2 on all 3 switches, then run 'spanning-tree vlan 10 priority 4096' and 'spanning-tree vlan 20 priority 4096' on Core-SW1.";
  } else if (t.indexOf("port-security") !== -1 || t.indexOf("sticky") !== -1) {
    tip = "On SW1: on access ports run 'switchport port-security', 'switchport port-security maximum 1', 'switchport port-security mac-address sticky', and 'switchport port-security violation restrict'.";
  } else if (t.indexOf("ping") !== -1 || t.indexOf("pc") !== -1) {
    tip = "On PC1 & PC2: set IP/mask/gateway via 'ipconfig <ip> <mask> <gateway>', then test connectivity with 'ping <target-ip>'.";
  }

printLine("[SMART HINT] Next Step: " + nextTask.label, "sys-msg");
printLine("   Tip: " + tip, "sys-msg");}
function showExactSolution() {
  activeHelperMode = "solution";
  showPinnedHelper("PINNED EXACT COMMANDS", runExactSolutionLogic);
}

function runExactSolutionLogic() {
  var tasks = getMissionTasks();
  var nextTask = null;
  for (var i = 0; i < tasks.length; i++) {
    if (!tasks[i].done) {
      nextTask = tasks[i];
      break;
    }
  }

  if (!nextTask) {
    printLine("[SOLUTION] All objectives for this mission are already complete!", "sys-msg");
    return;
  }

var t = nextTask.label.toLowerCase();
  printLine("[EXACT COMMANDS] For: " + nextTask.label, "sys-msg");
  if (currentMission === "boot1") {
    if (t.indexOf("wire") !== -1) { printLine("   Click 'Auto-Wire Lab' in the top toolbar.", "sys-msg"); return; }
    if (t.indexOf("pc1") !== -1) { printLine("On PC1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1", "sys-msg"); return; }
    if (t.indexOf("pc2") !== -1) { printLine("On PC2: ipconfig 192.168.1.20 255.255.255.0 192.168.1.1", "sys-msg"); return; }
    if (t.indexOf("ping") !== -1) { printLine("On PC1: ping 192.168.1.20", "sys-msg"); return; }
  }
  if (currentMission === "boot2") {
    if (t.indexOf("wire") !== -1) { printLine("   Click 'Auto-Wire Lab' in the top toolbar.", "sys-msg"); return; }
    if (t.indexOf("rename sw1") !== -1) {
      printLine("On SW1: enable", "sys-msg");
      printLine("On SW1: configure terminal", "sys-msg");
      printLine("On SW1: hostname Access-SW", "sys-msg");
      printLine("On SW1: vlan 10", "sys-msg");
      printLine("On SW1: name Staff", "sys-msg");
      printLine("On SW1: end", "sys-msg");
      return;
    }
    if (t.indexOf("assign sw1") !== -1) {
      printLine("On SW1: enable", "sys-msg");
      printLine("On SW1: configure terminal", "sys-msg");
      printLine("On SW1: int range fa0/1 - 2", "sys-msg");
      printLine("On SW1: switchport mode access", "sys-msg");
      printLine("On SW1: switchport access vlan 10", "sys-msg");
      printLine("On SW1: end", "sys-msg");
      return;
    }
    if (t.indexOf("pc1 (192.168.1.10)") !== -1) {
      printLine("On PC1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1", "sys-msg");
      printLine("On PC2: ipconfig 192.168.1.20 255.255.255.0 192.168.1.1", "sys-msg");
      return;
    }
    if (t.indexOf("ping 192.168.1.20") !== -1) { printLine("On PC1: ping 192.168.1.20", "sys-msg"); return; }
  }
  if (currentMission === "boot3") {
    if (t.indexOf("wire") !== -1) { printLine("   Click 'Auto-Wire Lab' in the top toolbar.", "sys-msg"); return; }
    if (t.indexOf("rename r1") !== -1) {
      printLine("On R1: enable", "sys-msg");
      printLine("On R1: configure terminal", "sys-msg");
      printLine("On R1: hostname Edge-RTR", "sys-msg");
      printLine("On R1: end", "sys-msg");
      return;
    }
    if (t.indexOf("configure r1 gi0/0") !== -1) {
      printLine("On R1: enable", "sys-msg");
      printLine("On R1: configure terminal", "sys-msg");
      printLine("On R1: interface gi0/0", "sys-msg");
      printLine("On R1: ip address 192.168.1.1 255.255.255.0", "sys-msg");
      printLine("On R1: no shutdown", "sys-msg");
      printLine("On R1: end", "sys-msg");
      return;
    }
    if (t.indexOf("set pc1 ip") !== -1) { printLine("On PC1: ipconfig 192.168.1.10 255.255.255.0 192.168.1.1", "sys-msg"); return; }
    if (t.indexOf("ping default gateway") !== -1) { printLine("On PC1: ping 192.168.1.1", "sys-msg"); return; }
  }

  if (t.indexOf("wire") !== -1 || t.indexOf("cable") !== -1) {
    printLine("   Click the 'Auto-Wire Lab' button in the top toolbar.", "sys-msg");
    return;
  }
    if (t.indexOf("bonus: assign valid ip addresses") !== -1) {
    var exKeys = Object.keys(devices);
    var hostNum = 20;
    for (var ei = 0; ei < exKeys.length; ei++) {
      var exId = exKeys[ei];
      if (isBaseMissionDevice(exId)) continue;
      var exObj = devices[exId];
      if (exObj && (exObj.type === "pc" || exObj.type === "server")) {
        var nic = exObj.interfaces ? exObj.interfaces["FastEthernet0"] : null;
        if (!nic || !nic.ip || nic.ip === "0.0.0.0") {
          printLine("On " + exId + ": ipconfig 192.168.10." + hostNum + " 255.255.255.0 192.168.10.1", "sys-msg");
          hostNum++;
        }
      }
    }
    return;
  }

  if (t.indexOf("bonus: bring up") !== -1) {
    var rKeys = Object.keys(devices);
    var rOctet = 1;
    for (var ri = 0; ri < rKeys.length; ri++) {
      var exRId = rKeys[ri];
      if (isBaseMissionDevice(exRId)) continue;
      var exRObj = devices[exRId];
      if (exRObj && exRObj.type === "router") {
        var upFound = false;
        var rIfNames = Object.keys(exRObj.interfaces || {});
        for (var rk = 0; rk < rIfNames.length; rk++) {
          if (exRObj.interfaces[rIfNames[rk]].adminUp) { upFound = true; break; }
        }
        if (!upFound) {
          printLine("On " + exRId + ": en", "sys-msg");
          printLine("On " + exRId + ": conf t", "sys-msg");
          printLine("On " + exRId + ": int gi0/0", "sys-msg");
          printLine("On " + exRId + ": ip add 10.200." + rOctet + ".1 255.255.255.0", "sys-msg");
          printLine("On " + exRId + ": no shut", "sys-msg");
          printLine("On " + exRId + ": end", "sys-msg");
          rOctet++;
        }
      }
    }
    return;
  }


    if (currentMission === "ticket105") {
    if (t.indexOf("vlan 10 & vlan 20") !== -1) {
      printLine("   On Core-SW1, Dist-SW2, and Access-SW3:", "sys-msg");
      printLine("   en -> conf t -> vlan 10 -> exit -> vlan 20 -> end", "sys-msg");
      return;
    }
    if (t.indexOf("802.1q trunk") !== -1) {
      printLine("   On Core-SW1, Dist-SW2, and Access-SW3:", "sys-msg");
      printLine("   conf t -> int range gi0/1 - 2 -> switchport mode trunk -> end", "sys-msg");
      return;
    }
    if (t.indexOf("priority 4096") !== -1) {
      printLine("   On Core-SW1:", "sys-msg");
      printLine("   conf t -> spanning-tree vlan 10 priority 4096 -> spanning-tree vlan 20 priority 4096 -> end", "sys-msg");
      return;
    }
    if (t.indexOf("access ports") !== -1) {
      printLine("   On Access-SW3: conf t -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> int fa0/2 -> switchport mode access -> switchport access vlan 20 -> end", "sys-msg");
      printLine("   On Core-SW1: conf t -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> end", "sys-msg");
      return;
    }
    printLine("   On Admin-PC: ipconfig 10.10.10.10 255.255.255.0 10.10.10.1", "sys-msg");
    printLine("   On Staff-PC: ipconfig 10.10.20.10 255.255.255.0 10.10.20.1", "sys-msg");
    printLine("   On Web-Srv: ipconfig 10.10.10.50 255.255.255.0 10.10.10.1", "sys-msg");
    printLine("   Then on Admin-PC run: ping 10.10.10.50", "sys-msg");
    return;
  }


    if (currentMission === "ticket104") {
    if (t.indexOf("wan") !== -1) {
      printLine("   HQ-RTR: en -> conf t -> int gi0/0 -> ip add 10.255.0.1 255.255.255.252 -> no shut -> int gi0/1 -> ip add 172.16.10.1 255.255.255.0 -> no shut -> exit -> ip route 192.168.10.0 255.255.255.0 10.255.0.2 -> end", "sys-msg");
      printLine("   Branch-RTR: en -> conf t -> int gi0/0 -> ip add 10.255.0.2 255.255.255.252 -> no shut -> int gi0/1 -> ip add 192.168.10.1 255.255.255.0 -> no shut -> exit -> ip route 0.0.0.0 0.0.0.0 10.255.0.1 -> end", "sys-msg");
      printLine("   HQ-Srv: ipconfig 172.16.10.10 255.255.255.0 172.16.10.1", "sys-msg");
    } else if (t.indexOf("dhcp") !== -1) {
      printLine("   HQ-RTR: en -> conf t -> ip dhcp excluded-address 192.168.10.1 192.168.10.9 -> ip dhcp pool BRANCH -> network 192.168.10.0 255.255.255.0 -> default-router 192.168.10.1 -> end", "sys-msg");
      printLine("   Branch-RTR: en -> conf t -> int gi0/1 -> ip helper-address 10.255.0.1 -> end", "sys-msg");
    } else if (t.indexOf("port-security") !== -1) {
      printLine("   Branch-SW: en -> conf t -> int range fa0/1 , fa0/11 -> switchport mode access -> switchport port-security -> switchport port-security maximum 1 -> switchport port-security mac-address sticky -> switchport port-security violation restrict -> end", "sys-msg");
    } else if (t.indexOf("renew") !== -1) {
      printLine("   Branch-PC1 & Branch-PC2: ipconfig /renew", "sys-msg");
    } else {
      printLine("   Branch-PC1: ping 172.16.10.10", "sys-msg");
    }
    return;
  }

    if (currentMission === "ticket106") {
    if (t.indexOf("dual links") !== -1) {
      printLine("   Auto-wire or connect Core-SW1 Gi0/1-2 to Dist-SW2 Gi0/1-2 using Crossover cables.", "sys-msg");
    } else if (t.indexOf("lacp") !== -1) {
      printLine("   On Core-SW1 & Dist-SW2: en -> conf t -> int range gi0/1 - 2 -> channel-group 1 mode active -> end", "sys-msg");
    } else if (t.indexOf("802.1q trunk") !== -1 || t.indexOf("svis") !== -1) {
      printLine("   On Core-SW1 & Dist-SW2: en -> conf t -> int port-channel 1 -> switchport mode trunk -> exit -> vlan 10 -> vlan 20 -> int vlan 10 -> ip add 10.10.10.1 255.255.255.0 -> int vlan 20 -> ip add 10.10.20.1 255.255.255.0 -> end", "sys-msg");
    } else if (t.indexOf("ip settings") !== -1) {
      printLine("   Eng-PC1: ipconfig 10.10.10.10 255.255.255.0 10.10.10.1 | Eng-PC2: ipconfig 10.10.20.10 255.255.255.0 10.10.20.1", "sys-msg");
    } else {
      printLine("   On Eng-PC1: ping 10.10.20.10", "sys-msg");
    }
    return;
  }
  if (currentMission === "ticket107") {
    if (t.indexOf("hsrp") !== -1) {
      printLine("   R1-Active: en -> conf t -> int gi0/0 -> ip add 192.168.10.1 255.255.255.0 -> standby 1 ip 192.168.10.254 -> standby 1 priority 110 -> standby 1 preempt -> no shut", "sys-msg");
      printLine("   R2-Standby: en -> conf t -> int gi0/0 -> ip add 192.168.10.2 255.255.255.0 -> standby 1 ip 192.168.10.254 -> standby 1 priority 100 -> no shut", "sys-msg");
    } else if (t.indexOf("cloud-srv") !== -1) {
      printLine("   Cloud-Srv: ipconfig 10.50.0.10 255.255.255.0 10.50.0.1", "sys-msg");
    } else {
      printLine("   Finance-PC: ipconfig 192.168.10.10 255.255.255.0 192.168.10.254 -> ping 10.50.0.10", "sys-msg");
    }
    return;
  }
  if (currentMission === "ticket108") {
    printLine("On Branch-RTR: en", "sys-msg");
    printLine("On Branch-RTR: conf t", "sys-msg");
    printLine("On Branch-RTR: ipv6 unicast-routing", "sys-msg");
    printLine("On Branch-RTR: int gi0/0", "sys-msg");
    printLine("On Branch-RTR: ipv6 address 2001:db8:1::2/64", "sys-msg");
    printLine("On Branch-RTR: no shut", "sys-msg");
    printLine("On Branch-RTR: int gi0/1", "sys-msg");
    printLine("On Branch-RTR: ipv6 address 2001:db8:ffff::1/64", "sys-msg");
    printLine("On Branch-RTR: no shut", "sys-msg");
    printLine("On Branch-RTR: ipv6 route 2001:db8:2::/64 2001:db8:ffff::2", "sys-msg");
    printLine("On Branch-RTR: end", "sys-msg");
    printLine("On Cloud-RTR: en", "sys-msg");
    printLine("On Cloud-RTR: conf t", "sys-msg");
    printLine("On Cloud-RTR: ipv6 unicast-routing", "sys-msg");
    printLine("On Cloud-RTR: int gi0/0", "sys-msg");
    printLine("On Cloud-RTR: ipv6 address 2001:db8:ffff::2/64", "sys-msg");
    printLine("On Cloud-RTR: no shut", "sys-msg");
    printLine("On Cloud-RTR: int gi0/1", "sys-msg");
    printLine("On Cloud-RTR: ipv6 address 2001:db8:2::1/64", "sys-msg");
    printLine("On Cloud-RTR: no shut", "sys-msg");
    printLine("On Cloud-RTR: ipv6 route 2001:db8:1::/64 2001:db8:ffff::1", "sys-msg");
    printLine("On Cloud-RTR: end", "sys-msg");
    printLine("On Dev-PC1: ipconfig /ipv6 2001:db8:1::10/64 2001:db8:1::2", "sys-msg");
    printLine("On Cloud-App-Srv: ipconfig /ipv6 2001:db8:2::10/64 2001:db8:2::1", "sys-msg");
    printLine("On Dev-PC1: ping 2001:db8:2::10", "sys-msg");
    return;
  }
  if (currentMission === "ticket110") {
    printLine("On Edge-FW-RTR: en", "sys-msg");
    printLine("On Edge-FW-RTR: conf t", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0", "sys-msg");
    printLine("On Edge-FW-RTR: no shut", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0.10", "sys-msg");
    printLine("On Edge-FW-RTR: encapsulation dot1Q 10", "sys-msg");
    printLine("On Edge-FW-RTR: ip add 192.168.10.1 255.255.255.0", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0.20", "sys-msg");
    printLine("On Edge-FW-RTR: encapsulation dot1Q 20", "sys-msg");
    printLine("On Edge-FW-RTR: ip add 192.168.20.1 255.255.255.0", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0.40", "sys-msg");
    printLine("On Edge-FW-RTR: encapsulation dot1Q 40", "sys-msg");
    printLine("On Edge-FW-RTR: ip add 172.16.40.1 255.255.255.0", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/1", "sys-msg");
    printLine("On Edge-FW-RTR: ip add 209.165.200.226 255.255.255.252", "sys-msg");
    printLine("On Edge-FW-RTR: no shut", "sys-msg");
    printLine("On Edge-FW-RTR: access-list 110 permit tcp any host 172.16.40.10 eq www", "sys-msg");
    printLine("On Edge-FW-RTR: access-list 110 permit tcp any host 172.16.40.10 eq 443", "sys-msg");
    printLine("On Edge-FW-RTR: access-list 110 deny ip 172.16.40.0 0.0.0.255 192.168.0.0 0.0.255.255", "sys-msg");
    printLine("On Edge-FW-RTR: access-list 110 permit ip any any", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0.40", "sys-msg");
    printLine("On Edge-FW-RTR: ip access-group 110 in", "sys-msg");
    printLine("On Edge-FW-RTR: access-list 1 permit 192.168.0.0 0.0.255.255", "sys-msg");
    printLine("On Edge-FW-RTR: ip nat inside source list 1 interface gi0/1 overload", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0.10", "sys-msg");
    printLine("On Edge-FW-RTR: ip nat inside", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0.20", "sys-msg");
    printLine("On Edge-FW-RTR: ip nat inside", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/0.40", "sys-msg");
    printLine("On Edge-FW-RTR: ip nat inside", "sys-msg");
    printLine("On Edge-FW-RTR: int gi0/1", "sys-msg");
    printLine("On Edge-FW-RTR: ip nat outside", "sys-msg");
    printLine("On Edge-FW-RTR: end", "sys-msg");
    printLine("On Staff-PC: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1", "sys-msg");
    printLine("On Guest-PC: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1", "sys-msg");
    printLine("On DMZ-Web-Srv: ipconfig 172.16.40.10 255.255.255.0 172.16.40.1", "sys-msg");
    printLine("On Staff-PC: ping 172.16.40.10", "sys-msg");
    return;
  }
  if (currentMission === "ticket111") {
    printLine("On HQ-Border-RTR: en", "sys-msg");
    printLine("On HQ-Border-RTR: conf t", "sys-msg");
    printLine("On HQ-Border-RTR: router ospf 1", "sys-msg");
    printLine("On HQ-Border-RTR: router-id 1.1.1.1", "sys-msg");
    printLine("On HQ-Border-RTR: network 10.0.0.0 0.255.255.255 area 0", "sys-msg");
    printLine("On HQ-Border-RTR: default-information originate", "sys-msg");
    printLine("On HQ-Border-RTR: end", "sys-msg");
    printLine("On Branch-Area10-RTR: en", "sys-msg");
    printLine("On Branch-Area10-RTR: conf t", "sys-msg");
    printLine("On Branch-Area10-RTR: router ospf 1", "sys-msg");
    printLine("On Branch-Area10-RTR: router-id 2.2.2.2", "sys-msg");
    printLine("On Branch-Area10-RTR: network 10.0.0.0 0.255.255.255 area 0", "sys-msg");
    printLine("On Branch-Area10-RTR: network 10.10.10.0 0.0.0.255 area 10", "sys-msg");
    printLine("On Branch-Area10-RTR: end", "sys-msg");
    printLine("On Branch-User-PC: ipconfig 10.10.10.10 255.255.255.0 10.10.10.1", "sys-msg");
    printLine("On Branch-User-PC: ping 8.8.8.8", "sys-msg");
    return;
  }
  if (currentMission === "ticket112") {
    printLine("On Access-SW: en", "sys-msg");
    printLine("On Access-SW: conf t", "sys-msg");
    printLine("On Access-SW: ip dhcp snooping", "sys-msg");
    printLine("On Access-SW: ip dhcp snooping vlan 10", "sys-msg");
    printLine("On Access-SW: int gi0/1", "sys-msg");
    printLine("On Access-SW: ip dhcp snooping trust", "sys-msg");
    printLine("On Access-SW: ip arp inspection vlan 10", "sys-msg");
    printLine("On Access-SW: end", "sys-msg");
    printLine("On HR-PC1: ipconfig /renew", "sys-msg");
    return;
  }
  if (currentMission === "ticket113") {
    printLine("On Core-RTR: en", "sys-msg");
    printLine("On Core-RTR: conf t", "sys-msg");
    printLine("On Core-RTR: ip domain-name ccna.lab", "sys-msg");
    printLine("On Core-RTR: crypto key generate rsa", "sys-msg");
    printLine("On Core-RTR: username admin secret cisco123", "sys-msg");
    printLine("On Core-RTR: line vty 0 4", "sys-msg");
    printLine("On Core-RTR: transport input ssh", "sys-msg");
    printLine("On Core-RTR: login local", "sys-msg");
    printLine("On Core-RTR: ntp server 10.99.99.50", "sys-msg");
    printLine("On Core-RTR: logging host 10.99.99.50", "sys-msg");
    printLine("On Core-RTR: end", "sys-msg");
    return;
  }
  if (currentMission === "ticket109") {
    if (t.indexOf("native vlan") !== -1) {
      printLine("   Floor2-SW: conf t -> int gi0/1 -> switchport trunk native vlan 1 -> end", "sys-msg");
    } else if (t.indexOf("gi0/0.20") !== -1) {
      printLine("   HQ-RTR: conf t -> int gi0/0.20 -> no shut -> end", "sys-msg");
    } else if (t.indexOf("fa0/1") !== -1) {
      printLine("   Floor2-SW: conf t -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> end", "sys-msg");
    } else {
      printLine("   User-PC1: ping 192.168.30.10", "sys-msg");
    }
    return;
  }
  if (currentMission === "ticket103") {
    if (t.indexOf("core-sw") !== -1) {
      printLine("   On Core-SW: en -> conf t -> vlan 10 -> vlan 20 -> vlan 30 -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> int fa0/11 -> switchport mode access -> switchport access vlan 20 -> int fa0/20 -> switchport mode access -> switchport access vlan 30 -> int gi0/1 -> switchport mode trunk -> end", "sys-msg");
    } else if (t.indexOf("edge-rtr") !== -1) {
      printLine("   On Edge-RTR: en -> conf t -> int gi0/0 -> no shut -> int gi0/0.10 -> encapsulation dot1Q 10 -> ip add 192.168.10.1 255.255.255.0 -> int gi0/0.20 -> encapsulation dot1Q 20 -> ip add 192.168.20.1 255.255.255.0 -> int gi0/0.30 -> encapsulation dot1Q 30 -> ip add 192.168.30.1 255.255.255.0 -> int gi0/1 -> ip add 209.165.200.226 255.255.255.252 -> no shut -> end", "sys-msg");
    } else if (t.indexOf("configure ips") !== -1) {
      printLine("   Nurse-PC: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1 | Guest-PC: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1 | EHR-Srv: ipconfig 192.168.30.10 255.255.255.0 192.168.30.1 | ISP-Srv: ipconfig 209.165.200.225 255.255.255.252 209.165.200.226", "sys-msg");
    } else if (t.indexOf("acl 101") !== -1) {
      printLine("   On Edge-RTR: en -> conf t -> access-list 101 deny ip 192.168.20.0 0.0.0.255 192.168.30.0 0.0.0.255 -> access-list 101 permit ip any any -> int gi0/0.20 -> ip access-group 101 in -> end", "sys-msg");
    } else {
      printLine("   On Edge-RTR: en -> conf t -> access-list 1 permit 192.168.0.0 0.0.255.255 -> ip nat inside source list 1 interface gi0/1 overload -> int gi0/0.10 -> ip nat inside -> int gi0/0.20 -> ip nat inside -> int gi0/1 -> ip nat outside -> end", "sys-msg");
    }
    return;
  } else

  if (currentMission === "ticket101") {
    if (t.indexOf("create vlan") !== -1) {
      printLine("   On Office-SW: en -> conf t -> vlan 10 -> name Sales -> vlan 20 -> name HR -> vlan 30 -> name Servers -> end", "sys-msg");
    } else if (t.indexOf("assign access") !== -1) {
      printLine("   On Office-SW: en -> conf t -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> int fa0/11 -> switchport mode access -> switchport access vlan 20 -> int fa0/20 -> switchport mode access -> switchport access vlan 30 -> end", "sys-msg");
    } else if (t.indexOf("trunk") !== -1) {
      printLine("   On Office-SW: en -> conf t -> int gi0/1 -> switchport mode trunk -> end", "sys-msg");
    } else if (t.indexOf("gi0/0.") !== -1) {
      printLine("   On HQ-RTR: en -> conf t -> int gi0/0 -> no shut -> int gi0/0.10 -> encapsulation dot1Q 10 -> ip add 192.168.10.1 255.255.255.0 -> int gi0/0.20 -> encapsulation dot1Q 20 -> ip add 192.168.20.1 255.255.255.0 -> int gi0/0.30 -> encapsulation dot1Q 30 -> ip add 192.168.30.1 255.255.255.0 -> end", "sys-msg");
    } else if (t.indexOf("configure ips") !== -1) {
      printLine("   Sales-PC: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1 | HR-PC: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1 | File-Srv: ipconfig 192.168.30.10 255.255.255.0 192.168.30.1", "sys-msg");
    } else {
      printLine("   On Sales-PC: ping 192.168.30.10", "sys-msg");
    }
    return;
  }

  if (currentMission === "ticket102") {
    if (t.indexOf("branch-rtr") !== -1) {
      printLine("   On Branch-RTR: en -> conf t -> int gi0/0 -> ip add 10.10.1.1 255.255.255.0 -> no shut -> int gi0/1 -> ip add 10.255.0.1 255.255.255.252 -> no shut -> router ospf 1 -> router-id 1.1.1.1 -> network 10.10.1.0 0.0.0.255 area 0 -> network 10.255.0.0 0.0.0.3 area 0 -> end", "sys-msg");
    } else if (t.indexOf("hq-core-rtr") !== -1) {
      printLine("   On HQ-Core-RTR: en -> conf t -> int gi0/1 -> ip add 10.255.0.2 255.255.255.252 -> no shut -> int gi0/0 -> ip add 10.20.1.1 255.255.255.0 -> no shut -> router ospf 1 -> router-id 2.2.2.2 -> network 10.255.0.0 0.0.0.3 area 0 -> network 10.20.1.0 0.0.0.255 area 0 -> end", "sys-msg");
    } else if (t.indexOf("configure ips") !== -1) {
      printLine("   Branch-PC1: ipconfig 10.10.1.10 255.255.255.0 10.10.1.1 | Branch-PC2: ipconfig 10.10.1.20 255.255.255.0 10.10.1.1 | App-Srv: ipconfig 10.20.1.10 255.255.255.0 10.20.1.1", "sys-msg");
    } else {
      printLine("   On Branch-PC1: ping 10.20.1.10", "sys-msg");
    }
    return;
  }

  if (currentMission === "mission2") {
    if (t.indexOf("create vlan") !== -1) {
      printLine("   On SW1: en -> conf t -> vlan 10 -> name Sales -> vlan 20 -> name Engineering -> end", "sys-msg");
    } else if (t.indexOf("pc1's switch port") !== -1) {
      printLine("   On SW1: en -> conf t -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> end", "sys-msg");
    } else if (t.indexOf("pc2's switch port") !== -1) {
      printLine("   On SW1: en -> conf t -> int fa0/11 -> switchport mode access -> switchport access vlan 20 -> end", "sys-msg");
    } else if (t.indexOf("sw1 port for r1") !== -1 || t.indexOf("uplink") !== -1) {
      printLine("   On SW1: en -> conf t -> int gi0/1 -> switchport mode access -> switchport access vlan 10 -> int gi0/2 -> switchport mode access -> switchport access vlan 20 -> end", "sys-msg");
    } else if (t.indexOf("no shutdown") !== -1 || t.indexOf("r1 gi0/0 and gi0/1") !== -1) {
      printLine("   On R1: en -> conf t -> int gi0/0 -> ip add 192.168.10.1 255.255.255.0 -> no shut -> int gi0/1 -> ip add 192.168.20.1 255.255.255.0 -> no shut -> end", "sys-msg");
    } else {
      printLine("   On PC1: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1 | On PC2: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1 -> then on PC1: ping 192.168.20.10", "sys-msg");
    }
    return;
  }

  if (currentMission === "daily") {
    var v1 = dailyChallenge.vlan1;
    var v2 = dailyChallenge.vlan2;
    var s1 = dailyChallenge.subnet1;
    var s2 = dailyChallenge.subnet2;
    if (t.indexOf("create vlan") !== -1) {
      printLine("   Switch to SW1 and type: en -> conf t -> vlan " + v1 + " -> vlan " + v2 + " -> end", "sys-msg");
    } else if (t.indexOf("assign pc1") !== -1) {
      printLine("   On SW1: conf t -> int fa0/1 -> switchport mode access -> switchport access vlan " + v1 + " -> int fa0/11 -> switchport mode access -> switchport access vlan " + v2 + " -> end", "sys-msg");
    } else if (t.indexOf("trunk") !== -1) {
      printLine("   On SW1: conf t -> int gi0/1 -> switchport mode trunk -> end", "sys-msg");
    } else if (t.indexOf("gi0/0.") !== -1) {
      printLine("   On R1: en -> conf t -> int gi0/0 -> no shut -> int gi0/0." + v1 + " -> encapsulation dot1Q " + v1 + " -> ip add " + s1 + ".1 255.255.255.0 -> int gi0/0." + v2 + " -> encapsulation dot1Q " + v2 + " -> ip add " + s2 + ".1 255.255.255.0 -> end", "sys-msg");
    } else {
      printLine("   On PC1: ipconfig " + s1 + ".10 255.255.255.0 " + s1 + ".1", "sys-msg");
      printLine("   On PC2: ipconfig " + s2 + ".10 255.255.255.0 " + s2 + ".1 -> then type: ping " + s1 + ".10", "sys-msg");
    }
    return;
  }
  if (currentMission === "mission3" || currentMission === "mission4" || currentMission === "mission5") {
    if (t.indexOf("access ports") !== -1 || t.indexOf("uplinks") !== -1) {
      printLine("   On SW1: en -> conf t -> vlan 10 -> name Sales -> vlan 20 -> name Engineering -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> int fa0/11 -> switchport mode access -> switchport access vlan 20 -> int gi0/1 -> switchport mode access -> switchport access vlan 10 -> int gi0/2 -> switchport mode access -> switchport access vlan 20 -> end", "sys-msg");
      return;
    }
    if (t.indexOf("gi0/0 and gi0/1") !== -1 || t.indexOf("r1 interfaces") !== -1) {
      printLine("   On R1: en -> conf t -> int gi0/0 -> ip add 192.168.10.1 255.255.255.0 -> no shut -> int gi0/1 -> ip add 192.168.20.1 255.255.255.0 -> no shut -> end", "sys-msg");
      printLine("   On PC1: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1", "sys-msg");
      printLine("   On PC2: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1", "sys-msg");
      return;
    }

    if (currentMission === "mission3") {
      if (t.indexOf("ospfv2") !== -1 || t.indexOf("router-id") !== -1 || t.indexOf("area 0") !== -1) {
        printLine("   On R1: en -> conf t -> router ospf 1 -> router-id 1.1.1.1 -> network 192.168.10.0 0.0.0.255 area 0 -> network 192.168.20.0 0.0.0.255 area 0 -> end", "sys-msg");
        return;
      }
      printLine("   On PC1: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1", "sys-msg");
      printLine("   On PC2: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1", "sys-msg");
      printLine("   On PC1: ping 192.168.20.10", "sys-msg");
      return;
    }
    if (currentMission === "mission4") {
      if (t.indexOf("exclude") !== -1) {
        printLine("   On R1: en -> conf t -> ip dhcp excluded-address 192.168.10.1 -> ip dhcp excluded-address 192.168.20.1 -> end", "sys-msg");
        return;
      }
      if (t.indexOf("pool") !== -1) {
        printLine("   On R1: en -> conf t -> ip dhcp pool VLAN10 -> network 192.168.10.0 255.255.255.0 -> default-router 192.168.10.1 -> ip dhcp pool VLAN20 -> network 192.168.20.0 255.255.255.0 -> default-router 192.168.20.1 -> end", "sys-msg");
        return;
      }
      printLine("   On PC1: ipconfig /renew", "sys-msg");
      printLine("   On PC2: ipconfig /renew", "sys-msg");
      printLine("   On PC1: ping 192.168.20.10", "sys-msg");
      return;
    }
    if (currentMission === "mission5") {
      if (t.indexOf("acl") !== -1 || t.indexOf("access-group") !== -1) {
        printLine("   On R1: en -> conf t -> access-list 10 deny 192.168.10.0 0.0.0.255 -> access-list 10 permit any -> int gi0/1 -> ip access-group 10 out -> end", "sys-msg");
        return;
      }
      printLine("   On PC1: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1", "sys-msg");
      printLine("   On PC2: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1", "sys-msg");
      printLine("   On PC1: ping 192.168.20.10", "sys-msg");
      return;
    }
  }
  if (currentMission === "mission6") {
    if (t.indexOf("access ports") !== -1) {
      printLine("   On SW1: en -> conf t -> vlan 10 -> name LAN -> vlan 20 -> name WAN -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> int fa0/11 -> switchport mode access -> switchport access vlan 20 -> int gi0/1 -> switchport mode access -> switchport access vlan 10 -> int gi0/2 -> switchport mode access -> switchport access vlan 20 -> end", "sys-msg");
    } else if (t.indexOf("209.165.200.224") !== -1) {
      printLine("   On R1: en -> conf t -> int gi0/0 -> ip add 192.168.10.1 255.255.255.0 -> no shut -> int gi0/1 -> ip add 209.165.200.225 255.255.255.252 -> no shut -> end", "sys-msg");
      printLine("   On PC1: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1", "sys-msg");
      printLine("   On PC2: ipconfig 209.165.200.226 255.255.255.252 209.165.200.225", "sys-msg");
    } else if (t.indexOf("overload") !== -1) {
      printLine("   On R1: en -> conf t -> access-list 1 permit 192.168.10.0 0.0.0.255 -> ip nat inside source list 1 interface gi0/1 overload -> end", "sys-msg");
    } else if (t.indexOf("ip nat inside") !== -1) {
      printLine("   On R1: en -> conf t -> int gi0/0 -> ip nat inside -> int gi0/1 -> ip nat outside -> end", "sys-msg");
    } else {
      printLine("   On PC1: ping 209.165.200.226", "sys-msg");
    }
    return;
  }


  if (currentMission === "mission7") {
    if (t.indexOf("access ports") !== -1) {
      printLine("   On SW1: en -> conf t -> vlan 10 -> name Sales -> vlan 20 -> name Engineering -> int fa0/1 -> switchport mode access -> switchport access vlan 10 -> int fa0/11 -> switchport mode access -> switchport access vlan 20 -> end", "sys-msg");
    } else if (t.indexOf("enable 'switchport port-security'") !== -1) {
      printLine("   On SW1: en -> conf t -> int fa0/1 -> switchport port-security -> int fa0/11 -> switchport port-security -> end", "sys-msg");
    } else if (t.indexOf("sticky") !== -1) {
      printLine("   On SW1: en -> conf t -> int fa0/1 -> switchport port-security maximum 2 -> switchport port-security mac-address sticky -> int fa0/11 -> switchport port-security maximum 2 -> switchport port-security mac-address sticky -> end", "sys-msg");
    } else if (t.indexOf("violation") !== -1) {
      printLine("   On SW1: en -> conf t -> int fa0/1 -> switchport port-security violation restrict -> int fa0/11 -> switchport port-security violation restrict -> end", "sys-msg");
    } else {
      printLine("   On SW1: en -> conf t -> vlan 99 -> name Native -> int gi0/1 -> switchport mode trunk -> switchport trunk native vlan 99 -> switchport trunk allowed vlan 10,20,99 -> end", "sys-msg");
    }
    return;
  }

  if (t.indexOf("vlan") !== -1 && t.indexOf("assign") === -1 && t.indexOf("trunk") === -1 && t.indexOf("native") === -1) {
    printLine("   On SW1: en -> conf t -> vlan 10 -> name Sales -> vlan 20 -> name Engineering -> end", "sys-msg");
   } else if (t.indexOf("native") !== -1 || t.indexOf("allowed") !== -1) {
    printLine("   On SW1: en -> conf t -> int gi0/1 -> switchport mode trunk -> switchport trunk native vlan 99 -> switchport trunk allowed vlan 10,20,99 -> end", "sys-msg");
  } else if (t.indexOf("trunk") !== -1) {
    var swUplink = (typeof getLinkForPort === "function" && getLinkForPort("R1", "GigabitEthernet0/0")) ? getLinkForPort("R1", "GigabitEthernet0/0").peerPort : "gi0/1"; printLine("   On SW1: en -> conf t -> int " + swUplink + " -> switchport mode trunk -> end", "sys-msg");
  } else if (t.indexOf("assign") !== -1 || t.indexOf("access") !== -1 || t.indexOf("uplink") !== -1) {
    var p1SwPort = (typeof getLinkForPort === "function" && getLinkForPort("PC1", "FastEthernet0")) ? getLinkForPort("PC1", "FastEthernet0").peerPort : "fa0/1"; var p2SwPort = (typeof getLinkForPort === "function" && getLinkForPort("PC2", "FastEthernet0")) ? getLinkForPort("PC2", "FastEthernet0").peerPort : "fa0/11"; printLine("   On SW1: en -> conf t -> int " + p1SwPort + " -> switchport mode access -> switchport access vlan 10 -> int " + p2SwPort + " -> switchport mode access -> switchport access vlan 20 -> end", "sys-msg");
  } else if (t.indexOf("subif") !== -1 || t.indexOf("gi0/0.") !== -1) {
    printLine("   On R1: en -> conf t -> int gi0/0 -> no shut -> int gi0/0.10 -> encapsulation dot1Q 10 -> ip add 192.168.10.1 255.255.255.0 -> int gi0/0.20 -> encapsulation dot1Q 20 -> ip add 192.168.20.1 255.255.255.0 -> end", "sys-msg");
  } else if (t.indexOf("ospf") !== -1) {
    printLine("   On R1: en -> conf t -> router ospf 1 -> router-id 1.1.1.1 -> network 192.168.10.0 0.0.0.255 area 0 -> network 192.168.20.0 0.0.0.255 area 0 -> end", "sys-msg");
  } else if (t.indexOf("dhcp") !== -1) {
    printLine("   On R1: ip dhcp excluded-address 192.168.10.1 -> ip dhcp excluded-address 192.168.20.1 -> ip dhcp pool VLAN10 -> network 192.168.10.0 255.255.255.0 -> default-router 192.168.10.1 -> ip dhcp pool VLAN20 -> network 192.168.20.0 255.255.255.0 -> default-router 192.168.20.1 (then run 'ipconfig /renew' on PC1 & PC2)", "sys-msg");
  } else if (t.indexOf("acl") !== -1 || t.indexOf("access-list") !== -1) {
    printLine("   On R1: en -> conf t -> access-list 10 deny 192.168.10.0 0.0.0.255 -> access-list 10 permit any -> int gi0/1 -> ip access-group 10 out -> end", "sys-msg");
  } else if (t.indexOf("nat") !== -1 || t.indexOf("pat") !== -1) {
    printLine("   On R1: en -> conf t -> int gi0/0 -> ip nat inside -> int gi0/1 -> ip nat outside -> exit -> access-list 1 permit 192.168.10.0 0.0.0.255 -> ip nat inside source list 1 interface gi0/1 overload -> end", "sys-msg");
  } else if (t.indexOf("port-security") !== -1 || t.indexOf("sticky") !== -1 || t.indexOf("violation") !== -1) {
    printLine("   On SW1: en -> conf t -> int fa0/1 -> switchport port-security -> switchport port-security maximum 1 -> switchport port-security mac-address sticky -> switchport port-security violation restrict -> end (repeat on fa0/11)", "sys-msg");
  } else {
    printLine("   On PC1: ipconfig 192.168.10.10 255.255.255.0 192.168.10.1 | On PC2: ipconfig 192.168.20.10 255.255.255.0 192.168.20.1 -> then ping 192.168.10.10", "sys-msg");
  }
}


function evaluateMission() {
  var tasks = getMissionTasks();
  var listEl = document.getElementById("mission-checklist");
  var btnEl = document.getElementById("btn-toggle-mission");
  if (!listEl || !btnEl) return;

  listEl.innerHTML = "";
  var completed = 0;
  var i;
  for (i = 0; i < tasks.length; i++) {
    var t = tasks[i];
    if (t.done) completed++;
    var li = document.createElement("li");
    li.className = t.done ? "task-done" : "";
    li.textContent = (t.done ? "[✓] " : "[ ] ") + t.label;
    listEl.appendChild(li);
  }

  btnEl.textContent = "Lab Mission (" + completed + "/" + tasks.length + ")";
    var bannerEl = document.getElementById("mission-complete-banner");
  if (bannerEl) {
    if (tasks.length > 0 && completed === tasks.length) {
      bannerEl.classList.remove("hidden");
    } else {
      bannerEl.classList.add("hidden");
    }
  }
  if (activeHelperMode === "hint") {
    showPinnedHelper("SMART HINT (STAYS VISIBLE)", runSmartHintLogic);
  } else if (activeHelperMode === "solution") {
    showPinnedHelper("PINNED EXACT COMMANDS", runExactSolutionLogic);
  }

}

function saveLabState() {
  var snapshot = {
    currentMission: currentMission,
    dailyChallenge: dailyChallenge,
    devices: devices,
    links: links,
    activeDeviceId: activeDeviceId
  };

  localStorage.setItem("ccna_sim_save_v1", JSON.stringify(snapshot));
  cablingStatus.textContent = "Lab saved to browser storage!";
}

function loadLabState() {
  var raw = localStorage.getItem("ccna_sim_save_v1");
  if (!raw) {
    cablingStatus.textContent = "No saved lab found in browser.";
    return;
  }
  var snapshot = JSON.parse(raw);
  var savedMission = snapshot.currentMission || "mission1";
  var selectEl = document.getElementById("mission-select");
  if (selectEl) selectEl.value = savedMission;
  switchMission(savedMission);
    if (snapshot.dailyChallenge) {
    dailyChallenge = snapshot.dailyChallenge;
    if (savedMission === "daily") {
      var titleEl = document.getElementById("mission-title");
      var storyEl = document.getElementById("mission-story");
      if (titleEl) titleEl.textContent = "Daily CCNA Challenge: VLAN " + dailyChallenge.vlan1 + " & VLAN " + dailyChallenge.vlan2;
      if (storyEl) storyEl.textContent = "Wire PC1->Fa0/1, PC2->Fa0/11, SW1 Gi0/1->R1 Gi0/0. Configure VLAN " + dailyChallenge.vlan1 + " (" + dailyChallenge.subnet1 + ".0/24) & VLAN " + dailyChallenge.vlan2 + " (" + dailyChallenge.subnet2 + ".0/24) with 802.1Q trunking, Router-on-a-Stick subinterfaces (.1), PC IPs (.10), and verify end-to-end ping!";
    }
  }

  devices = snapshot.devices;
  if (devices.R1 && !devices.R1.ospf) {
    devices.R1.ospf = { processId: null, routerId: "", networks: new Array(), passiveIfaces: new Array() };
  }
  if (devices.R1 && !devices.R1.dhcp) {
    devices.R1.dhcp = { excluded: new Array(), pools: {}, bindings: new Array(), currentPool: null };
  }
  if (devices.R1 && !devices.R1.acls) {
    devices.R1.acls = {};
  }
  if (devices.R1 && !devices.R1.nat) {
    devices.R1.nat = { insideIfaces: new Array(), outsideIfaces: new Array(), rules: new Array(), translations: new Array() };
  }
  links = snapshot.links;
  renderTopologyUI();
  switchDevice(snapshot.activeDeviceId || "R1");
  renderCables();
  cablingStatus.textContent = "Saved lab loaded successfully!";
}
function exportLabJson() {
  var snapshot = {
    currentMission: currentMission,
    dailyChallenge: dailyChallenge,
    devices: devices,
    links: links,
    activeDeviceId: activeDeviceId
  };
  var dataStr = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(snapshot, null, 2));
  var dlAnchor = document.createElement("a");
  dlAnchor.setAttribute("href", dataStr);
  dlAnchor.setAttribute("download", "ccna-lab-" + currentMission + ".json");
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  document.body.removeChild(dlAnchor);
  cablingStatus.textContent = "Exported lab to ccna-lab-" + currentMission + ".json!";
}

function importLabJson(event) {
  var file = event.target.files && event.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var snapshot = JSON.parse(e.target.result);
      if (!snapshot || !snapshot.devices) {
        cablingStatus.textContent = "Invalid CCNA Lab JSON file.";
        return;
      }
      var savedMission = snapshot.currentMission || "sandbox";
      var selectEl = document.getElementById("mission-select");
      if (selectEl) selectEl.value = savedMission;
      switchMission(savedMission);
      if (snapshot.dailyChallenge) {
        dailyChallenge = snapshot.dailyChallenge;
      }
      devices = snapshot.devices;
      links = snapshot.links || new Array();
      var firstId = Object.keys(devices).at(0);
      renderTopologyUI();
      switchDevice(snapshot.activeDeviceId && devices[snapshot.activeDeviceId] ? snapshot.activeDeviceId : firstId);
      renderCables();
      evaluateMission();
      cablingStatus.textContent = "Imported " + file.name + " successfully!";
    } catch (err) {
      cablingStatus.textContent = "Failed to parse JSON lab file.";
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

renderTopologyUI();
switchDevice("R1");
renderCables();
evaluateMission();

/* === v74 PART 1: SLA TIMER, 1U FACEPLATE & EXAM QUIZ === */
var slaTimerInterval = null;
var slaSecondsLeft = 480;
var slaTimerActive = false;
var faceplateVisible = true;
var quizAskedCount = 0;
var quizCorrectCount = 0;
var quizStreakCount = 0;
var currentQuizItem = null;

var quizDifficultyFilter = "all";

var ccnaQuizBank = new Array(
  { q: "What is the default Administrative Distance (AD) of OSPF?", opts: new Array("90", "100", "110", "120"), ans: 2, level: "medium", exp: "Think of AD as trustworthiness. OSPF has a default trust score of 110 (lower is more trustworthy, like EIGRP at 90)." },
  { q: "Which Spanning Tree (STP) port state forwards user traffic and learns MAC addresses?", opts: new Array("Blocking", "Listening", "Learning", "Forwarding"), ans: 3, level: "medium", exp: "Only the Forwarding state lets computers actually talk and pass data back and forth." },
  { q: "What is the usable host count in a /26 IPv4 subnet?", opts: new Array("30", "62", "126", "254"), ans: 1, level: "medium", exp: "A /26 subnet leaves 6 bits for computers, giving 62 usable desks after reserving the network and broadcast addresses." },
  { q: "Which HSRP virtual MAC address corresponds to HSRP version 1 group 1?", opts: new Array("0000.0c07.ac01", "0000.0c9f.f001", "0100.5e00.0002", "ffff.ffff.ffff"), ans: 0, level: "hard", exp: "HSRP version 1 always starts with 0000.0c07.ac and ends with the group number in hex (01 for group 1)." },
  { q: "What are the default OSPF Hello and Dead intervals on a broadcast Ethernet network?", opts: new Array("5s Hello / 20s Dead", "10s Hello / 40s Dead", "30s Hello / 120s Dead", "15s Hello / 60s Dead"), ans: 1, level: "medium", exp: "Routers check on each other every 10 seconds (Hello). If no reply comes for 40 seconds (4 times Hello), the neighbor is declared dead." },
  { q: "Which IPv6 address prefix is reserved for Link-Local unicast addresses?", opts: new Array("2001:db8::/32", "fc00::/7", "fe80::/10", "ff00::/8"), ans: 2, level: "hard", exp: "Link-local addresses always start with fe80::. Think of it like local hallway chatter that doesn't leave the room." },
  { q: "Which LACP EtherChannel mode actively initiates negotiation with the remote switch?", opts: new Array("on", "desirable", "passive", "active"), ans: 3, level: "medium", exp: "Active mode means the switch speaks up first to bundle cables together, unlike passive which waits quietly." },
  { q: "What wildcard mask matches a single /32 host IP address in a Cisco ACL?", opts: new Array("255.255.255.255", "0.0.0.255", "0.0.0.0", "255.255.255.0"), ans: 2, level: "hard", exp: "Wildcard mask 0.0.0.0 means 'match every single digit exactly', targeting just one exact computer." },
  { q: "Which DHCP message is sent first by a client to locate available DHCP servers?", opts: new Array("DHCP Offer", "DHCP Request", "DHCP Discover", "DHCP Ack"), ans: 2, level: "medium", exp: "A new PC shouts out a 'Discover' message into the room like a customer asking 'Is anyone here handing out IP addresses?'" },
  { q: "Which command enables IPv6 packet forwarding on a Cisco IOS router?", opts: new Array("ipv6 enable", "ipv6 unicast-routing", "ip routing ipv6", "ipv6 cef"), ans: 1, level: "hard", exp: "You must flip the master switch with 'ipv6 unicast-routing' or the router will ignore IPv6 entirely." },
  { q: "What is the wildcard mask for a /28 subnet?", opts: new Array("0.0.0.15", "0.0.0.31", "0.0.0.7", "255.255.255.240"), ans: 0, level: "medium", exp: "A /28 subnet block has 16 total IP addresses, leaving 15 numbers for the wildcard mask (16 - 1)." },
  { q: "In OSPF, what state comes immediately after the 2-Way state on a broadcast network?", opts: new Array("ExStart", "Init", "Loading", "Full"), ans: 0, level: "medium", exp: "Once two routers wave hello (2-Way), they enter ExStart to figure out who is in charge of sharing map details." },
  { q: "Which OSPF router type generates Type 3 Summary LSAs between different areas?", opts: new Array("Internal Router", "Area Border Router (ABR)", "Autonomous System Boundary Router (ASBR)", "Designated Router (DR)"), ans: 1, level: "medium", exp: "An ABR sits right on the border between Area 0 and other areas, acting like a customs checkpoint." },
  { q: "What is the IEEE standard for Rapid Spanning Tree Protocol (RSTP)?", opts: new Array("802.1D", "802.1Q", "802.1W", "802.1X"), ans: 2, level: "easy", exp: "RSTP (802.1W) is the fast superhero upgrade to old classic STP (802.1D), converging in seconds instead of minutes." },
  { q: "Which feature blocks unauthorized BPDUs on edge ports to prevent topology loops?", opts: new Array("BPDU Guard", "PortFast", "Root Guard", "Loop Guard"), ans: 0, level: "medium", exp: "BPDU Guard acts like a bouncer, instantly shutting down any port if an unauthorized switch tries to plug in." },
  { q: "What port does CAPWAP use for control traffic between a WLC and lightweight access points?", opts: new Array("UDP 5246", "UDP 5247", "TCP 443", "TCP 12233"), ans: 0, level: "hard", exp: "UDP port 5246 carries the management instructions (control), while 5247 carries user Wi-Fi data." },
  { q: "What is the multicast address used by OSPF routers for all-SPFRouters?", opts: new Array("224.0.0.5", "224.0.0.6", "224.0.0.9", "239.255.255.250"), ans: 0, level: "medium", exp: "224.0.0.5 is the VIP club lounge address where all OSPF routers listen for neighbor updates." },
  { q: "Which IPv6 address type is automatically configured using EUI-64 based on the MAC address?", opts: new Array("Global Unicast", "Unique Local", "Link-Local", "Anycast"), ans: 2, level: "hard", exp: "EUI-64 takes a hardware MAC address, chops it in half, inserts ff:fe in the middle, and makes a link-local address." },
  { q: "What protocol is used by Cisco DNA Center / Catalyst Center for programmatic controller integration?", opts: new Array("SNMP", "REST APIs over HTTPS", "Telnet", "TFTP"), ans: 1, level: "hard", exp: "Modern controllers talk to apps using standard web REST APIs over HTTPS, just like smartphone apps." },
  { q: "In JSON syntax, what enclosing character denotes an array of items?", opts: new Array("Curly braces {}", "Square brackets []", "Parentheses ()", "Angle brackets <>"), ans: 1, level: "easy", exp: "Square brackets [] hold an ordered list (array) of items, like a shopping list." },
  { q: "What is the administrative distance of static routes pointing to an exit interface?", opts: new Array("0", "1", "90", "110"), ans: 1, level: "easy", exp: "A manually typed static route has a trust score of 1, making it almost always trusted over dynamic protocols." },
  { q: "Which command verifies dynamic Layer 2 DHCP snooping bindings on a switch?", opts: new Array("show ip dhcp snooping binding", "show ip dhcp binding", "show mac address-table", "show port-security"), ans: 0, level: "hard", exp: "'show ip dhcp snooping binding' displays the security guard's log of which PC owns which IP address." },
  { q: "What is the default TCP port for secure shell (SSH) remote management?", opts: new Array("TCP 23", "TCP 80", "TCP 443", "TCP 22"), ans: 3, level: "easy", exp: "SSH uses TCP port 22 to encrypt your terminal session so hackers cannot read your password." },
  { q: "Which Cisco IOS command generates an RSA crypto key pair required for SSH?", opts: new Array("crypto key generate rsa", "ip ssh secure", "security rsa generate", "ssl key create"), ans: 0, level: "hard", exp: "'crypto key generate rsa' creates the digital lock and key required before SSH can encrypt traffic." },
  { q: "What type of wireless authentication uses 802.1X and a RADIUS server for enterprise security?", opts: new Array("WPA2-PSK", "WPA3-Personal", "WPA2/WPA3 Enterprise", "Open Authentication"), ans: 2, level: "medium", exp: "Enterprise Wi-Fi requires every user to log in with personal credentials checked against a central RADIUS/ISE server." },
  { q: "Which Spanning Tree port role is selected on a non-root switch for the path with the lowest root path cost?", opts: new Array("Designated Port", "Root Port", "Alternate Port", "Disabled Port"), ans: 1, level: "medium", exp: "The Root Port is your switch's front door pointing directly toward the root bridge." },
  { q: "What IPv4 prefix length corresponds to a subnet mask of 255.255.255.192?", opts: new Array("/24", " /25", "/26", "/27"), ans: 2, level: "medium", exp: "255.255.255.192 turns on 26 network bits from the left (/26)." },
  { q: "Which wireless WLAN architecture utilizes centralized controllers to manage thin access points?", opts: new Array("Autonomous APs", "Controller-Based (Capwap / WLC)", "Ad-hoc Mesh", "Bridge Mode"), ans: 1, level: "medium", exp: "A Wireless LAN Controller (WLC) acts like the brain, managing all the thin access points centrally." },
  { q: "What Syslog severity level corresponds to Debugging messages?", opts: new Array("Level 0", "Level 3", "Level 4", "Level 7"), ans: 3, level: "medium", exp: "Syslog severity 7 is Debugging, which prints ultra-detailed troubleshooting logs (the most chatty level)." }
);

function formatSlaClock(sec) {
  var m = Math.floor(sec / 60);
  var s = sec % 60;
  return (m < 10 ? "0" + m : "" + m) + ":" + (s < 10 ? "0" + s : "" + s);
}

function updateSlaTimerUI() {
  var btn = document.getElementById("sla-timer-btn");
  if (!btn) return;
  var isTicket = currentMission && currentMission.indexOf("ticket") === 0;
  if (!isTicket) { btn.classList.add("hidden"); stopSlaTimer(); return; }
  btn.classList.remove("hidden");
  btn.classList.remove("sla-warn");
  btn.classList.remove("sla-crit");
  if (!slaTimerActive) { btn.textContent = "SLA: " + formatSlaClock(slaSecondsLeft) + " (Start)"; return; }
  btn.textContent = "SLA: " + formatSlaClock(slaSecondsLeft);
  if (slaSecondsLeft <= 45) btn.classList.add("sla-crit");
  else if (slaSecondsLeft <= 120) btn.classList.add("sla-warn");
}

function stopSlaTimer() {
  if (slaTimerInterval) { clearInterval(slaTimerInterval); slaTimerInterval = null; }
  slaTimerActive = false;
}

function toggleSlaTimer() {
  if (slaTimerActive) { stopSlaTimer(); updateSlaTimerUI(); return; }
  if (slaSecondsLeft <= 0) slaSecondsLeft = 480;
  slaTimerActive = true;
  updateSlaTimerUI();
  slaTimerInterval = setInterval(function() {
    if (!slaTimerActive) return;
    slaSecondsLeft--;
    if (slaSecondsLeft <= 0) {
      slaSecondsLeft = 0; stopSlaTimer(); updateSlaTimerUI();
      var btn = document.getElementById("sla-timer-btn");
      if (btn) btn.textContent = "SLA EXPIRED (Retry)";
      return;
    }
    updateSlaTimerUI();
  }, 1000);
}

function awardBonusXp(points, reasonText) {
  var raw = localStorage.getItem("ccna_sim_career_v1");
  var data = raw ? JSON.parse(raw) : { xp: 0, completed: {} };
  data.xp = (data.xp || 0) + points;
  localStorage.setItem("ccna_sim_career_v1", JSON.stringify(data));
  if (typeof updateCareerPill === "function") updateCareerPill();
  if (cablingStatus && reasonText) cablingStatus.textContent = reasonText + " (+" + points + " XP)";
}

/* === v74 PART 2: 1U FACEPLATE & EXAM QUIZ === */
function toggleFaceplatePanel() {
  faceplateVisible = !faceplateVisible;
  var panel = document.getElementById("faceplate-panel");
  var btn = document.getElementById("btn-faceplate");
  if (!panel) return;
  if (faceplateVisible) { panel.classList.remove("hidden"); if (btn) btn.classList.add("active"); renderFaceplatePanel(); }
  else { panel.classList.add("hidden"); if (btn) btn.classList.remove("active"); }
}

function renderFaceplatePanel() {
  if (!faceplateVisible) return;
  var panel = document.getElementById("faceplate-panel");
  if (!panel) return;
  var dev = devices[activeDeviceId];
  if (!dev) { panel.innerHTML = ""; return; }
  var modelLabel = dev.type === "router" ? "CISCO 2911 ISR" : (dev.type === "switch" ? "CATALYST 2960-24TT" : "HOST NIC");
  var ifaceNames = dev.interfaces ? Object.keys(dev.interfaces) : new Array();
  var portsHtml = "";
  for (var i = 0; i < ifaceNames.length; i++) {
    var ifName = ifaceNames[i];
    if (ifName.indexOf(".") !== -1) continue;
    var ifObj = dev.interfaces[ifName];
    var isUp = ifObj && !ifObj.shutdown && ifObj.connectedTo;
    var isBlk = ifObj && ifObj.stpState && ifObj.stpState.indexOf("BLK") !== -1;
    var cls = "fp-port" + (isBlk ? " blk" : (isUp ? " up" : ""));
    var shortName = ifName.replace("FastEthernet", "Fa").replace("GigabitEthernet", "Gi").replace("Port-channel", "Po");
    var peerInfo = ifObj && ifObj.connectedTo ? (" -> " + ifObj.connectedTo) : " (Unplugged)";
    var ipInfo = ifObj && ifObj.ip ? (" [" + ifObj.ip + "]") : "";
    portsHtml += "<div class=\"" + cls + "\" title=\"" + ifName + ipInfo + peerInfo + "\" onclick=\"cablingStatus.textContent='" + dev.name + " " + ifName + ipInfo + peerInfo + "'\"><div class=\"fp-led\"></div><div class=\"fp-label\">" + shortName + "</div></div>";
  }
  panel.innerHTML = "<div class=\"faceplate-header\"><span>1U FRONT PANEL &mdash; " + dev.name + " (" + modelLabel + ")</span><span>Green = Link Up &bull; Amber = STP BLK &bull; Gray = Down</span></div><div class=\"faceplate-chassis\"><div class=\"faceplate-badge\">" + modelLabel + "</div><div class=\"faceplate-ports\">" + portsHtml + "</div></div>";
}

function openExamQuizModal() {
  var modal = document.getElementById("quiz-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  if (!currentQuizItem) loadNextQuizQuestion();
}

function closeExamQuizModal() {
  var modal = document.getElementById("quiz-modal");
  if (modal) modal.classList.add("hidden");
}

function setQuizDifficulty(diff) {
  quizDifficultyFilter = diff;
  loadNextQuizQuestion();
}

function loadNextQuizQuestion() {
  var filtered = new Array();
  for (var i = 0; i < ccnaQuizBank.length; i++) {
    if (quizDifficultyFilter === "all" || ccnaQuizBank[i].level === quizDifficultyFilter) {
      filtered.push(ccnaQuizBank[i]);
    }
  }
  if (filtered.length === 0) filtered = ccnaQuizBank;
  var idx = Math.floor(Math.random() * filtered.length);
  currentQuizItem = filtered[idx];
  var qEl = document.getElementById("quiz-question-text");
  var listEl = document.getElementById("quiz-options-list");
  var fbEl = document.getElementById("quiz-feedback-box");
  if (qEl) qEl.textContent = currentQuizItem.q + " [" + currentQuizItem.level.toUpperCase() + "]";
  if (fbEl) { fbEl.classList.add("hidden"); fbEl.textContent = ""; }
  if (listEl) {
    var html = "";
    for (var j = 0; j < currentQuizItem.opts.length; j++) {
      html += "<button type=\"button\" class=\"quiz-opt-btn\" onclick=\"submitQuizAnswer(" + j + ", this)\">" + String.fromCharCode(65 + j) + ". " + currentQuizItem.opts[j] + "</button>";
    }
    listEl.innerHTML = html;
  }
}

function submitQuizAnswer(selectedIdx, btnEl) {
  if (!currentQuizItem) return;
  var listEl = document.getElementById("quiz-options-list");
  var fbEl = document.getElementById("quiz-feedback-box");
  var scoreEl = document.getElementById("quiz-score-bar");
  var buttons = listEl ? listEl.querySelectorAll(".quiz-opt-btn") : new Array();
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].disabled = true;
    if (i === currentQuizItem.ans) buttons[i].classList.add("correct");
  }
  quizAskedCount++;
  var xpReward = currentQuizItem.level === "hard" ? 25 : (currentQuizItem.level === "medium" ? 15 : 10);
  if (selectedIdx === currentQuizItem.ans) {
    quizCorrectCount++;
    quizStreakCount++;
    awardBonusXp(xpReward, "Quiz Correct!");
    if (fbEl) fbEl.textContent = "Correct (+" + xpReward + " XP)! " + currentQuizItem.exp;
  } else {
    quizStreakCount = 0;
    if (btnEl) btnEl.classList.add("wrong");
    if (fbEl) fbEl.textContent = "Not quite. " + currentQuizItem.exp;
  }
  if (fbEl) fbEl.classList.remove("hidden");
  if (scoreEl) scoreEl.textContent = "Score: " + quizCorrectCount + " / " + quizAskedCount + " \u2022 Streak: " + quizStreakCount;
}

/* === v74 PART 3: CERTIFICATE, DAYLIGHT THEME & HOOKS === */
function openCertModal() {
  var modal = document.getElementById("cert-modal");
  if (!modal) return;
  var savedName = localStorage.getItem("ccna_sim_learner_name") || "";
  var inputEl = document.getElementById("cert-name-input");
  if (inputEl && !inputEl.value) inputEl.value = savedName;
  updateCertPreview();
  modal.classList.remove("hidden");
}

function closeCertModal() {
  var modal = document.getElementById("cert-modal");
  if (modal) modal.classList.add("hidden");
}

function updateCertPreview() {
  var inputEl = document.getElementById("cert-name-input");
  var nameEl = document.getElementById("cert-learner-name");
  var rankEl = document.getElementById("cert-rank-val");
  var xpEl = document.getElementById("cert-xp-val");
  var labsEl = document.getElementById("cert-labs-val");
  var dateEl = document.getElementById("cert-date-val");
  var entered = inputEl ? inputEl.value.trim() : "";
  if (entered) localStorage.setItem("ccna_sim_learner_name", entered);
  if (nameEl) nameEl.textContent = entered || "NetOps Engineer";
  var raw = localStorage.getItem("ccna_sim_career_v1");
  var data = raw ? JSON.parse(raw) : { xp: 0 };
  var xp = data.xp || 0;
  var rawLabs = localStorage.getItem("ccna_completed_labs");
  var compMap = rawLabs ? JSON.parse(rawLabs) : {};
  var completedCount = Object.keys(compMap).length;
  var certTierTitle = "CCNA Boot Camp Trainee";
  if (completedCount >= 24) {
    certTierTitle = "Tier 3: Senior NetOps Career Architect (Master)";
  } else if (completedCount >= 11) {
    certTierTitle = "Tier 2: CCNA Routing & Switching Specialist";
  } else if (completedCount >= 5) {
    certTierTitle = "Tier 1: CCNA Fundamentals Associate";
  }
  if (rankEl) rankEl.textContent = certTierTitle;
  if (xpEl) xpEl.textContent = xp + " XP";
  if (labsEl) labsEl.textContent = completedCount + " / 24";
  if (dateEl) dateEl.textContent = new Date().toISOString().slice(0, 10);
}

function applySavedTheme() {
  var saved = localStorage.getItem("ccna_sim_theme") || "noc";
  var sel = document.getElementById("theme-select");
  if (sel) sel.value = saved;
  document.body.classList.remove("theme-daylight", "theme-slate", "theme-matrix");
  if (saved === "daylight") {
    document.body.classList.add("theme-daylight");
  } else if (saved === "slate") {
    document.body.classList.add("theme-slate");
  } else if (saved === "matrix") {
    document.body.classList.add("theme-matrix");
  }
}

function setAppTheme(themeName) {
  localStorage.setItem("ccna_sim_theme", themeName);
  applySavedTheme();
}

var origSwitchMissionV73 = switchMission;
switchMission = function(missionId) {
  stopSlaTimer();
  slaSecondsLeft = 480;
  origSwitchMissionV73(missionId);
  updateSlaTimerUI();
  renderFaceplatePanel();
};

var origSwitchDeviceV73 = switchDevice;
switchDevice = function(devId) {
  origSwitchDeviceV73(devId);
  renderFaceplatePanel();
};

var origEvaluateMissionV73 = evaluateMission;
evaluateMission = function() {
  origEvaluateMissionV73();
  renderFaceplatePanel();
  var tasks = getMissionTasks();
  if (tasks.length > 0) {
    var completedCount = 0;
    for (var i = 0; i < tasks.length; i++) {
      if (tasks[i].done) completedCount++;
    }
    if (completedCount === tasks.length) {
      var raw = localStorage.getItem("ccna_completed_labs");
      var compMap = raw ? JSON.parse(raw) : {};
      if (!compMap[currentMission]) {
        compMap[currentMission] = true;
        localStorage.setItem("ccna_completed_labs", JSON.stringify(compMap));
        awardBonusXp(50, "Mission Completed!");
      }
    }
  }
  var banner = document.getElementById("mission-complete-banner");
  if (slaTimerActive && banner && !banner.classList.contains("hidden")) {
    stopSlaTimer();
    updateSlaTimerUI();
    awardBonusXp(50, "P1 Outage Solved Under SLA!");
  }
};

/* === v97 SUBNET HELPER & FRIENDLY CLI TIPS === */
var subnetBitsState = new Array(1, 1, 1, 1, 1, 1, 1, 1);

function openSubnetHelper() {
  var modal = document.getElementById("subnet-modal");
  if (modal) modal.classList.remove("hidden");
  renderSubnetBits();
  updateSubnetCalculation();
}

function closeSubnetHelper() {
  var modal = document.getElementById("subnet-modal");
  if (modal) modal.classList.add("hidden");
}

function renderSubnetBits() {
  var row = document.getElementById("subnet-bits-row");
  if (!row) return;
  var weights = new Array(128, 64, 32, 16, 8, 4, 2, 1);
  var html = "";
  for (var i = 0; i < 8; i++) {
    var activeClass = subnetBitsState[i] === 1 ? "active" : "";
    html += "<div class=\"subnet-bit-card " + activeClass + "\" onclick=\"toggleSubnetBit(" + i + ")\">" +
      "<div class=\"subnet-bit-val\">" + subnetBitsState[i] + "</div>" +
      "<div class=\"subnet-bit-num\">" + weights[i] + "</div>" +
    "</div>";
  }
  row.innerHTML = html;
}

function toggleSubnetBit(idx) {
  subnetBitsState[idx] = subnetBitsState[idx] === 1 ? 0 : 1;
  // enforce left-to-right contiguous mask rule for standard subnets
  for (var i = idx + 1; i < 8; i++) {
    if (subnetBitsState[idx] === 0) subnetBitsState[i] = 0;
  }
  for (var j = 0; j < idx; j++) {
    if (subnetBitsState[idx] === 1) subnetBitsState[j] = 1;
  }
  renderSubnetBits();
  updateSubnetCalculation();
}

function setSubnetPreset(cidr) {
  var activeCount = cidr >= 24 ? (cidr - 24) : 0;
  if (activeCount > 8) activeCount = 8;
  for (var i = 0; i < 8; i++) {
    subnetBitsState[i] = i < activeCount ? 1 : 0;
  }
  renderSubnetBits();
  updateSubnetCalculation();
}

function updateSubnetCalculation() {
  var weights = new Array(128, 64, 32, 16, 8, 4, 2, 1);
  var decVal = 0;
  var netBitsCount = 24;
  for (var i = 0; i < 8; i++) {
    if (subnetBitsState[i] === 1) {
      decVal += weights[i];
      netBitsCount++;
    }
  }
  var maskStr = "255.255.255." + decVal;
  var hostBits = 32 - netBitsCount;
  var totalIps = Math.pow(2, hostBits);
  var usableHosts = totalIps > 2 ? totalIps - 2 : (totalIps === 2 ? 2 : 1);

  var maskEl = document.getElementById("sub-res-mask");
  var cidrEl = document.getElementById("sub-res-cidr");
  var totalEl = document.getElementById("sub-res-total");
  var hostsEl = document.getElementById("sub-res-hosts");
  var expEl = document.getElementById("subnet-easy-explanation");

  if (maskEl) maskEl.textContent = maskStr;
  if (cidrEl) cidrEl.textContent = "/" + netBitsCount;
  if (totalEl) totalEl.textContent = totalIps;
  if (hostsEl) hostsEl.textContent = usableHosts;

  if (expEl) {
    expEl.innerHTML = "<strong>Easy English:</strong> A /" + netBitsCount + " subnet mask (" + maskStr + ") locks " + netBitsCount + " bits for the network name, leaving " + hostBits + " bits (" + totalIps + " total IPs, " + usableHosts + " usable hosts) for computers.";
  }
}

applySavedTheme();
updateSlaTimerUI();







// ================= v137 LOCKED STEP HELPER + COLOR DEVICE BADGES =================
var liveHelperActiveMode = "";
var lockedStepIndex = -1;

function toggleMobileTools() {
  var drawer = document.getElementById("mobile-tools-drawer");
  if (drawer) drawer.classList.toggle("open");
}

function setBottomCardTab(tab) {
  var taskBtn = document.getElementById("tab-card-tasks");
  var cliBtn = document.getElementById("tab-card-cli");
  var drawer = document.getElementById("mission-drawer");
  if (typeof evaluateMission === "function") evaluateMission();
  if (tab === "tasks") {
    if (drawer && !drawer.classList.contains("hidden")) {
      drawer.classList.add("hidden");
      if (taskBtn) taskBtn.classList.remove("active");
      if (cliBtn) cliBtn.classList.add("active");
    } else {
      if (drawer) drawer.classList.remove("hidden");
      if (taskBtn) taskBtn.classList.add("active");
      if (cliBtn) cliBtn.classList.remove("active");
    }
  } else {
    if (drawer) drawer.classList.add("hidden");
    if (cliBtn) cliBtn.classList.add("active");
    if (taskBtn) taskBtn.classList.remove("active");
  }
}

function buildCompactStudyBar() {
  if (document.getElementById("compact-study-bar")) return;
  var card = document.getElementById("bottom-card");
  var tabs = card ? card.querySelector(".bottom-card-tabs") : null;
  if (!card || !tabs) return;
  var bar = document.createElement("div");
  bar.id = "compact-study-bar";
  bar.className = "compact-study-bar hidden";
  bar.innerHTML =
    '<button type="button" class="study-pill hint" onclick="activateLiveHelper(\'hint\')">Need a Hint?</button>' +
    '<button type="button" class="study-pill cmd" onclick="activateLiveHelper(\'solution\')">Exact Commands</button>' +
    '<button type="button" class="study-pill concept" onclick="activateLiveHelper(\'concept\')">Learn Concept</button>' +
    '<button type="button" class="study-pill break" onclick="breakCurrentLab()">Break My Lab</button>';
  card.insertBefore(bar, tabs.nextSibling);
}

function colorizeHelperDeviceNames() {
  var bodyEl = document.getElementById("helper-box-body");
  if (!bodyEl) return;
  var rawText = bodyEl.getAttribute("data-raw-text") || bodyEl.textContent || "";
  bodyEl.setAttribute("data-raw-text", rawText);
  var lines = rawText.replace(/\r\n/g, "\n").split("\n");
  var htmlLines = new Array();
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    line = line.replace(/^(\[EXACT COMMANDS\]\s*For:.*)/i, '<span class="helper-step-sub" style="color:#f59e0b;font-weight:700;">$1</span>');
    line = line.replace(/^(On\s+((?:R\d+|Router\d*|Edge-FW-RTR|HQ-Border-RTR|Branch-Area10-RTR|Core-RTR|Core-SW1|Dist-SW2|Access-SW3|Edge-RTR|HQ-RTR|Branch-RTR|Cloud-RTR|Access-SW|Core-SW|Office-SW|HQ-Core-RTR|Floor2-SW|Mgmt-SW)):)(.*)$/i, '<span style="background:rgba(56,189,248,0.2);color:#38bdf8;padding:2px 6px;border-radius:4px;font-weight:700;margin-right:4px;">$1</span><span style="color:#bae6fd;font-family:Consolas,monospace;">$3</span>');
    line = line.replace(/^(On\s+((?:SW\d+|Switch\d*|Office-SW|Core-SW|Dist-SW|Access-SW|Mgmt-SW)):)(.*)$/i, '<span style="background:rgba(52,211,153,0.2);color:#34d399;padding:2px 6px;border-radius:4px;font-weight:700;margin-right:4px;">$1</span><span style="color:#a7f3d0;font-family:Consolas,monospace;">$3</span>');
    line = line.replace(/^(On\s+((?:PC\d+|SRV\d*|Server\d*|Sales-PC|HR-PC|File-Srv|App-Srv|Nurse-PC|Guest-PC|EHR-Srv|ISP-Srv|HQ-Srv|Branch-PC1|Branch-PC2|Admin-PC|Syslog-NTP-Srv|Staff-PC|DMZ-Web-Srv|ISP-Client|Branch-User-PC|Rogue-PC|User-PC1|User-PC2|Print-Srv|Dev-PC1|Cloud-App-Srv|Cloud-ISP-Srv)):)(.*)$/i, '<span style="background:rgba(251,191,36,0.2);color:#fbbf24;padding:2px 6px;border-radius:4px;font-weight:700;margin-right:4px;">$1</span><span style="color:#fde68a;font-family:Consolas,monospace;">$3</span>');
    htmlLines.push(line);
  }
  bodyEl.innerHTML = htmlLines.join("<br>");
}

function activateLiveHelper(mode) {
  liveHelperActiveMode = mode;
  lockedStepIndex = -1;
  var bar = document.getElementById("compact-study-bar");
  var taskBtn = document.getElementById("tab-card-tasks");
  var cliBtn = document.getElementById("tab-card-cli");
  if (bar) bar.classList.add("hidden");
  if (cliBtn) cliBtn.classList.add("active");
  if (taskBtn) taskBtn.classList.remove("active");
  renderLiveHelperNow();
}

function renderLiveHelperNow() {
  if (!liveHelperActiveMode) return;
  var box = document.getElementById("mission-helper-box");
  var card = document.getElementById("bottom-card");
  var termHeader = card ? card.querySelector(".terminal-header") : null;
  if (box && card && termHeader && box.parentNode !== card) {
    card.insertBefore(box, termHeader);
  }
  var tasks = (typeof getMissionTasks === "function") ? getMissionTasks() : [];
  var firstUndone = -1;
  for (var i = 0; i < tasks.length; i++) {
    if (!tasks[i].done) { firstUndone = i; break; }
  }
  lockedStepIndex = firstUndone;

  if (liveHelperActiveMode === "hint" && typeof showSmartHint === "function") showSmartHint();
  else if (liveHelperActiveMode === "solution" && typeof showExactSolution === "function") showExactSolution();
  else if (liveHelperActiveMode === "concept" && typeof showConceptGuide === "function") showConceptGuide();

  var titleEl = document.getElementById("helper-box-title");
  if (titleEl && tasks && tasks.length) {
    if (firstUndone === -1) {
      titleEl.textContent = "Completed (" + tasks.length + "/" + tasks.length + ")";
    } else {
      titleEl.textContent = "Step " + (firstUndone + 1) + "/" + tasks.length + ": " + tasks[firstUndone].label;
    }
  }
  colorizeHelperDeviceNames();
}

function checkAdvanceLiveHelper() {
  if (!liveHelperActiveMode) return;
  var tasks = (typeof getMissionTasks === "function") ? getMissionTasks() : [];
  if (!tasks || !tasks.length) return;
  if (lockedStepIndex >= 0 && lockedStepIndex < tasks.length && tasks[lockedStepIndex].done) {
    renderLiveHelperNow();
  }
}

var origCloseHelper = window.closeMissionHelper;
window.closeMissionHelper = function() {
  liveHelperActiveMode = "";
  lockedStepIndex = -1;
  if (typeof origCloseHelper === "function") origCloseHelper();
};

function submitCliInput() {
  var input = document.getElementById("cli-input");
  if (!input) return;
  var rawVal = (input.value || ""); if (rawVal.indexOf("->") !== -1 || rawVal.indexOf("\n") !== -1) { input.value = ""; runCommandLinesBatch(rawVal); return; } var cmd = rawVal.replace(/^On\s+[A-Za-z0-9_-]+:\s*/i, "");
  input.value = "";
  if (typeof processCommand === "function") processCommand(cmd);
  if (typeof evaluateMission === "function") evaluateMission();
  checkAdvanceLiveHelper();
}

function syncMobilePromptPlaceholder() {
  var promptEl = document.getElementById("prompt");
  var inputEl = document.getElementById("cli-input");
  if (!promptEl || !inputEl) return;
  if (window.innerWidth <= 1024) {
    inputEl.setAttribute("placeholder", (promptEl.textContent || "Router>") + " type command...");
  } else {
    inputEl.removeAttribute("placeholder");
  }
}

setTimeout(buildCompactStudyBar, 120);
setInterval(function() {
  syncMobilePromptPlaceholder();
  checkAdvanceLiveHelper();
}, 700);


// ================= v145 DIRECT IN-APP PASTE CHIP =================
function runCommandLinesBatch(rawText) {
  if (!rawText) return false;
  var lines = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  var ran = false;
  var inp = document.getElementById("cli-input");
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line || line.indexOf("[EXACT COMMANDS]") === 0 || line.indexOf("[HINT]") === 0 || line.indexOf("[CONCEPT") === 0 || line.indexOf("[SOLUTION]") === 0) continue;
    var subCmds = line.split(/\s*->\s*|\s*\|\s*/);
    for (var j = 0; j < subCmds.length; j++) {
      var singleCmd = subCmds[j].trim().replace(/^then\s+/i, "");
      var devMatch = singleCmd.match(/^On\s+([A-Za-z0-9_-]+):\s*(.*)$/i);
      if (devMatch) {
        var targetName = devMatch[1].trim();
        singleCmd = devMatch[2].trim();
        if (typeof devices === "object" && devices) {
          var dKeys = Object.keys(devices);
          for (var d = 0; d < dKeys.length; d++) {
            var k = dKeys[d];
            if (k.toLowerCase() === targetName.toLowerCase() || (devices[k].hostname && devices[k].hostname.toLowerCase() === targetName.toLowerCase())) {
              if (typeof switchDevice === "function") switchDevice(k);
              break;
            }
          }
        }
      }
      if (singleCmd.length > 0) {
        if (inp) inp.value = "";
        if (typeof processCommand === "function") processCommand(singleCmd);
        if (typeof evaluateMission === "function") evaluateMission();
        ran = true;
      }
    }
  }
  if (ran && typeof checkAdvanceLiveHelper === "function") checkAdvanceLiveHelper();
  return ran;
}

function pasteCopiedHelperCmds() {
  if (window.lastCopiedHelperCmds && runCommandLinesBatch(window.lastCopiedHelperCmds)) {
    if (cliInput) cliInput.focus();
    return;
  }
  if (navigator.clipboard && navigator.clipboard.readText) {
    navigator.clipboard.readText().then(function(txt) {
      if (txt && runCommandLinesBatch(txt)) {
        if (cliInput) cliInput.focus();
      }
    }).catch(function() {});
  }
}


// ================= v156 AUTO-CLOSE MOBILE TOOLS MENU ON TAP =================
(function setupMobileToolsAutoClose() {
  document.addEventListener("click", function(e) {
    var drawer = document.getElementById("mobile-tools-drawer");
    var toggleBtn = document.getElementById("btn-mobile-tools");
    if (!drawer || !drawer.classList.contains("open")) return;
    var target = e.target;
    if (toggleBtn && (target === toggleBtn || toggleBtn.contains(target))) return;
    if (drawer.contains(target)) {
      if (target.tagName === "SELECT" || target.tagName === "OPTION") return;
      if (target.closest && target.closest("button")) {
        setTimeout(function() { drawer.classList.remove("open"); }, 60);
      }
      return;
    }
    drawer.classList.remove("open");
  }, true);
})();

// ================= v158 AUTO-CLOSE MISSION POPOVER ON ACTION OR OUTSIDE TAP =================
(function setupMissionDrawerAutoClose() {
  document.addEventListener("click", function(e) {
    if (window.innerWidth > 1024) return;
    var drawer = document.getElementById("mission-drawer");
    var topBtn = document.getElementById("btn-toggle-mission");
    var tabBtn = document.getElementById("tab-card-tasks");
    if (!drawer || drawer.classList.contains("hidden")) return;
    var target = e.target;
    if ((topBtn && (target === topBtn || topBtn.contains(target))) || (tabBtn && (target === tabBtn || tabBtn.contains(target)))) return;
    if (drawer.contains(target)) {
      if (target.closest && target.closest("button")) {
        setTimeout(function() { setBottomCardTab("cli"); }, 60);
      }
      return;
    }
    setBottomCardTab("cli");
  }, true);
})();
if (typeof renderFaceplatePanel === 'function') { renderFaceplatePanel(); }


/* === v162 PACKET TRACER PRO + FULL-WIDTH 24-PORT 1U RACK === */
if (!localStorage.getItem("ccna_v162_migrated")) {
  localStorage.setItem("ccna_sim_theme", "ptpro");
  localStorage.setItem("ccna_v162_migrated", "1");
}
applySavedTheme = function() {
  var saved = localStorage.getItem("ccna_sim_theme") || "ptpro";
  var sel = document.getElementById("theme-select");
  if (sel) sel.value = saved;
  document.body.classList.remove("theme-ptpro", "theme-daylight", "theme-slate", "theme-matrix");
  if (saved === "ptpro") document.body.classList.add("theme-ptpro");
  else if (saved === "daylight") document.body.classList.add("theme-daylight");
  else if (saved === "slate") document.body.classList.add("theme-slate");
  else if (saved === "matrix") document.body.classList.add("theme-matrix");
};
renderFaceplatePanel = function() {
  var panel = document.getElementById("faceplate-panel");
  if (!panel) return;
  if (!faceplateVisible) { panel.classList.add("hidden"); return; }
  panel.classList.remove("hidden");
  var dev = devices[activeDeviceId] || devices["SW1"] || devices["R1"];
  var devLabel = dev ? (dev.hostname || activeDeviceId) : "SW1";
  var ifKeys = (dev && dev.interfaces) ? Object.keys(dev.interfaces) : new Array();
  var portsHtml = "";
  for (var i = 1; i <= 24; i++) {
    var ifName = ifKeys[i - 1] || ("Fa0/" + i);
    var iface = (dev && dev.interfaces && dev.interfaces[ifName]) ? dev.interfaces[ifName] : null;
    var st = "down";
    if (iface && (iface.status === "up" || iface.connectedTo)) st = "up";
    if (iface && iface.stpState === "BLK") st = "blk";
    portsHtml += "<div class=\"fp-rj45 " + st + "\" title=\"" + devLabel + " " + ifName + "\"><span>" + i + "</span><span class=\"led\"></span></div>";
  }
  panel.innerHTML = "<div class=\"fp-rack-24\"><div class=\"fp-ear\"><span class=\"fp-screw\"></span><span class=\"fp-screw\"></span></div><div class=\"faceplate-badge\">CISCO &bull; " + devLabel + "</div><div class=\"fp-grid-24\">" + portsHtml + "</div><div class=\"fp-ear\"><span class=\"fp-screw\"></span><span class=\"fp-screw\"></span></div></div>";
};
applySavedTheme();
renderFaceplatePanel();


/* === v164 REALISTIC CISCO 1U RACK FACEPLATE WITH 24 RJ45 + 4 SFP PORTS === */
renderFaceplatePanel = function() {
  var panel = document.getElementById("faceplate-panel");
  if (!panel) return;
  if (!faceplateVisible) { panel.classList.add("hidden"); return; }
  panel.classList.remove("hidden");
  var dev = devices[activeDeviceId] || devices["SW1"] || devices["R1"];
  var devLabel = dev ? (dev.hostname || activeDeviceId) : "SW1";
  var ifKeys = (dev && dev.interfaces) ? Object.keys(dev.interfaces) : new Array();
  var portsHtml = "";
  for (var i = 1; i <= 24; i++) {
    var ifName = ifKeys[i - 1] || ("Fa0/" + i);
    var iface = (dev && dev.interfaces && dev.interfaces[ifName]) ? dev.interfaces[ifName] : null;
    var st = "down";
    if (iface && (iface.status === "up" || iface.connectedTo)) st = "up";
    if (iface && iface.stpState === "BLK") st = "blk";
    portsHtml += "<div class=\"fp-rj45 " + st + "\" title=\"" + devLabel + " " + ifName + "\"><span>" + i + "</span><span class=\"led\"></span></div>";
  }
  var logoHtml = "<div class=\"fp-cisco-logo\"><div class=\"fp-cisco-bars\"><span style=\"height:4px\"></span><span style=\"height:7px\"></span><span style=\"height:10px\"></span><span style=\"height:6px\"></span><span style=\"height:10px\"></span><span style=\"height:7px\"></span><span style=\"height:4px\"></span></div><div>CISCO</div></div>";
  var sfpHtml = "<div class=\"fp-sfp-bank\"><div class=\"fp-sfp\">G1</div><div class=\"fp-sfp\">G2</div><div class=\"fp-sfp\">G3</div><div class=\"fp-sfp\">G4</div></div>";
  panel.innerHTML = "<div class=\"fp-rack-24\"><div class=\"fp-ear\"><span class=\"fp-screw\"></span><span class=\"fp-screw\"></span></div>" + logoHtml + "<div class=\"faceplate-badge\">" + devLabel + "</div><div class=\"fp-grid-24\">" + portsHtml + "</div>" + sfpHtml + "<div class=\"fp-ear\"><span class=\"fp-screw\"></span><span class=\"fp-screw\"></span></div></div>";
};
renderFaceplatePanel();


/* === v167 LIVE HEADER TELEMETRY, SPLIT-PANE DRAWER & INTERACTIVE PORT TELEMETRY === */
function updateHeaderTelemetryV167() {
  var rankEl = document.getElementById("career-rank");
  var xpEl = document.getElementById("career-xp");
  var hdrXp = document.getElementById("header-xp-badge");
  if (hdrXp && rankEl && xpEl) {
    hdrXp.textContent = rankEl.textContent + " \u2022 " + xpEl.textContent;
  }
  var hdrLink = document.getElementById("header-link-badge");
  if (hdrLink && typeof cables !== "undefined") {
    hdrLink.textContent = "\u25CF Links: " + cables.length + " Active";
  }
}
function inspectRackPort(devLabel, ifName, st, ipText, peerText) {
  var tel = document.getElementById("fp-port-telemetry");
  if (!tel) return;
  var stateWord = (st === "up") ? "UP (1000Mbps Full)" : ((st === "blk") ? "STP BLK" : "DOWN");
  tel.textContent = devLabel + " " + ifName + " | " + stateWord + ipText + peerText;
}
renderFaceplatePanel = function() {
  var panel = document.getElementById("faceplate-panel");
  if (!panel) return;
  if (!faceplateVisible) { panel.classList.add("hidden"); return; }
  panel.classList.remove("hidden");
  var dev = devices[activeDeviceId] || devices["SW1"] || devices["R1"];
  var devLabel = dev ? (dev.hostname || activeDeviceId) : "SW1";
  var ifKeys = (dev && dev.interfaces) ? Object.keys(dev.interfaces) : new Array();
  var portsHtml = "";
  for (var i = 1; i <= 24; i++) {
    var ifName = ifKeys[i - 1] || ("Fa0/" + i);
    var iface = (dev && dev.interfaces && dev.interfaces[ifName]) ? dev.interfaces[ifName] : null;
    var st = "down";
    if (iface && (iface.status === "up" || iface.connectedTo)) st = "up";
    if (iface && iface.stpState === "BLK") st = "blk";
    var ipText = (iface && iface.ip) ? (" | IP: " + iface.ip) : ((iface && iface.vlan) ? (" | VLAN " + iface.vlan) : "");
    var peerText = (iface && iface.connectedTo) ? (" -> " + iface.connectedTo) : "";
    var evArgs = "'" + devLabel + "','" + ifName + "','" + st + "','" + ipText + "','" + peerText + "'";
    portsHtml += "<div class=\"fp-rj45 " + st + "\" onmouseenter=\"inspectRackPort(" + evArgs + ")\" onclick=\"inspectRackPort(" + evArgs + ")\" title=\"" + devLabel + " " + ifName + ipText + peerText + "\"><span>" + i + "</span><span class=\"led\"></span></div>";
  }
  var logoHtml = "<div class=\"fp-cisco-logo\"><div class=\"fp-cisco-bars\"><span style=\"height:4px\"></span><span style=\"height:7px\"></span><span style=\"height:10px\"></span><span style=\"height:6px\"></span><span style=\"height:10px\"></span><span style=\"height:7px\"></span><span style=\"height:4px\"></span></div><div>CISCO</div></div>";
  var telHtml = "<div id=\"fp-port-telemetry\" class=\"fp-port-telemetry\">Hover/tap any port for VLAN &amp; link status</div>";
  var sfpHtml = "<div class=\"fp-sfp-bank\"><div class=\"fp-sfp\">G1</div><div class=\"fp-sfp\">G2</div><div class=\"fp-sfp\">G3</div><div class=\"fp-sfp\">G4</div></div>";
  panel.innerHTML = "<div class=\"fp-rack-24\"><div class=\"fp-ear\"><span class=\"fp-screw\"></span><span class=\"fp-screw\"></span></div>" + logoHtml + "<div class=\"faceplate-badge\">" + devLabel + "</div><div class=\"fp-grid-24\">" + portsHtml + "</div>" + telHtml + sfpHtml + "<div class=\"fp-ear\"><span class=\"fp-screw\"></span><span class=\"fp-screw\"></span></div></div>";
  updateHeaderTelemetryV167();
};
if (typeof setBottomCardTab === "function") {
  var origSetTabV167 = setBottomCardTab;
  setBottomCardTab = function(tabName) {
    origSetTabV167(tabName);
    if (tabName === "tasks") document.body.classList.add("drawer-open");
    else document.body.classList.remove("drawer-open");
  };
}
renderFaceplatePanel();
updateHeaderTelemetryV167();
