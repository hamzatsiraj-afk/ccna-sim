// ==========================================
// CCNA Simulator — Week 1, Day 4
// Multi-Device Engine: Router (R1) + Switch (SW1)
// ==========================================

function createSwitchInterfaces() {
  var interfaces = {};
  for (var i = 1; i <= 24; i++) {
    interfaces["FastEthernet0/" + i] = {
      short: "Fa0/" + i,
      status: "up",
      protocol: "up",
      mode: "dynamic auto",
      vlan: 1,
      nativeVlan: 1,       // NEW: 802.1Q native VLAN
      allowedVlans: "all", // NEW: 802.1Q allowed VLANs
      description: ""
    };
  }
  for (var j = 1; j <= 2; j++) {
    interfaces["GigabitEthernet0/" + j] = {
      short: "Gi0/" + j,
      status: "up",
      protocol: "up",
      mode: "dynamic auto",
      vlan: 1,
      nativeVlan: 1,       // NEW: 802.1Q native VLAN
      allowedVlans: "all", // NEW: 802.1Q allowed VLANs
      description: ""
    };
  }
  return interfaces;
}



var devices = {
  R1: {
    type: "router",
    hostname: "R1",
    mode: "user",
    selectedInterfaces: new Array(),
    interfaces: {
      "GigabitEthernet0/0": {
        short: "Gi0/0",
        ip: "unassigned",
        mask: "",
        status: "administratively down",
        protocol: "down"
      },
      "GigabitEthernet0/1": {
        short: "Gi0/1",
        ip: "unassigned",
        mask: "",
        status: "administratively down",
        protocol: "down"
      },
      "GigabitEthernet0/2": {
        short: "Gi0/2",
        ip: "unassigned",
        mask: "",
        status: "administratively down",
        protocol: "down"
      }
    },
    startupConfig: null,
    outputHTML: '<div class="line-info">Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M)</div><div class="line-info">Type \'?\' for available commands.</div><br>',
    history: new Array(),
    historyIndex: -1
  },

  SW1: {
    type: "switch",
    hostname: "SW1",
    mode: "user",
    selectedInterfaces: new Array(),
    selectedVlan: null,
    vlans: {
      1: { name: "default", status: "active" },
      1002: { name: "fddi-default", status: "act/unsup" },
      1003: { name: "token-ring-default", status: "act/unsup" },
      1004: { name: "fddinet-default", status: "act/unsup" },
      1005: { name: "trnet-default", status: "act/unsup" }
    },
    interfaces: createSwitchInterfaces(),
    startupConfig: null,
    outputHTML: '<div class="line-info">Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M)</div><div class="line-info">Type \'?\' for available commands.</div><br>',
    history: new Array(),
    historyIndex: -1
  }
};

var activeDeviceKey = "R1";

// DOM Elements
var outputEl = document.getElementById("terminal-output");
var inputEl = document.getElementById("cli-input");
var promptEl = document.getElementById("prompt");
var modeBadgeEl = document.getElementById("mode-badge");
var tabButtons = document.querySelectorAll(".device-tab");

function getDev() {
  return devices.R1 && activeDeviceKey === "SW1" ? devices.SW1 : devices.R1;
}

// ==========================================
// UI & Prompt Rendering
// ==========================================

function getPromptString(dev) {
  switch (dev.mode) {
    case "user":
      return dev.hostname + ">";
    case "priv":
      return dev.hostname + "#";
    case "config":
      return dev.hostname + "(config)#";
    case "config-if":
      return dev.hostname + "(config-if)#";
    case "config-if-range":
      return dev.hostname + "(config-if-range)#";
    case "config-vlan":
      return dev.hostname + "(config-vlan)#";
    default:
      return dev.hostname + ">";
  }
}

function getModeBadgeText(dev) {
  var labels = {
    user: "User EXEC",
    priv: "Privileged EXEC",
    config: "Global Config",
    "config-if": "Interface Config",
    "config-if-range": "Interface Range Config",
    "config-vlan": "VLAN Config"
  };
  return labels.hasOwnProperty(dev.mode) ? labels[dev.mode] : "User EXEC";
}

function updateUI() {
  var dev = getDev();
  promptEl.textContent = getPromptString(dev);
  modeBadgeEl.textContent = getModeBadgeText(dev);
  outputEl.innerHTML = dev.outputHTML;
  outputEl.scrollTop = outputEl.scrollHeight;

  tabButtons.forEach(function (btn) {
    btn.classList.toggle("active", btn.getAttribute("data-device") === activeDeviceKey);
  });
}

function printLine(text, className) {
  var dev = getDev();
  var div = document.createElement("div");
  if (className) div.className = className;
  div.textContent = text;
  outputEl.appendChild(div);
  dev.outputHTML = outputEl.innerHTML;
  outputEl.scrollTop = outputEl.scrollHeight;
}

// Switch between R1 and SW1
tabButtons.forEach(function (btn) {
  btn.addEventListener("click", function () {
    activeDeviceKey = btn.getAttribute("data-device");
    updateUI();
    inputEl.focus();
  });
});

document.querySelector(".terminal-window").addEventListener("click", function (e) {
  if (!e.target.closest(".device-tab")) {
    inputEl.focus();
  }
});

// ==========================================
// Interface Parsing Helpers
// ==========================================

function normalizeInterfaceName(raw) {
  var clean = raw.trim().toLowerCase();
    var match = clean.match(/^(fa|fastethernet|gi|g|gigabitethernet)\s*(\d+\/\d+(?:\.\d+)?)$/);
  if (!match) return null;


  var typePart = match.at(1);
  var numPart = match.at(2);
  var prefix = typePart.startsWith("f") ? "FastEthernet" : "GigabitEthernet";
  return prefix + numPart;
}

function parseInterfaceRange(dev, rawRange) {
  var parts = rawRange.split(",");
  var resolved = new Array();

  for (var p = 0; p < parts.length; p++) {
    var trimmed = parts.at(p).trim().toLowerCase();
    var rangeMatch = trimmed.match(
      /^(fa|fastethernet|gi|g|gigabitethernet)\s*(\d+)\/(\d+)\s*-\s*(\d+)$/
    );

    if (rangeMatch) {
      var prefix = rangeMatch.at(1).startsWith("f") ? "FastEthernet" : "GigabitEthernet";
      var slot = rangeMatch.at(2);
      var start = parseInt(rangeMatch.at(3), 10);
      var end = parseInt(rangeMatch.at(4), 10);

      if (start > end) return null;

      for (var i = start; i <= end; i++) {
        var fullName = prefix + slot + "/" + i;
        if (!dev.interfaces.hasOwnProperty(fullName)) return null;
        if (resolved.indexOf(fullName) === -1) resolved.push(fullName);
      }
    } else {
      var single = normalizeInterfaceName(trimmed);
      if (!single || !dev.interfaces.hasOwnProperty(single)) return null;
      if (resolved.indexOf(single) === -1) resolved.push(single);
    }
  }

  return resolved.length > 0 ? resolved : null;
}

function isDefaultVlan(vlanId) {
  return vlanId === 1 || vlanId === 1002 || vlanId === 1003 || vlanId === 1004 || vlanId === 1005;
}

// ==========================================
// Command Execution Engine
// ==========================================

function handleCommand(rawInput) {
  var dev = getDev();
  var trimmed = rawInput.trim();
  var currentPrompt = getPromptString(dev);

  printLine(currentPrompt + " " + trimmed, "line-command");

  if (!trimmed) return;

  dev.history.push(trimmed);
  dev.historyIndex = dev.history.length;

  var tokens = trimmed.split(/\s+/);
  var cmd = tokens.at(0).toLowerCase();

  if (trimmed === "?") {
    showHelp(dev);
    return;
  }

  var configModes = new Array("config", "config-if", "config-if-range", "config-vlan");
  if (configModes.indexOf(dev.mode) !== -1 && cmd === "do") {
    var subCmd = tokens.slice(1).join(" ");
    if (!subCmd) {
      printLine("% Incomplete command.", "line-error");
      return;
    }
    executePrivilegedCommand(dev, subCmd);
    return;
  }

  switch (dev.mode) {
    case "user":
      handleUserMode(dev, tokens);
      break;
    case "priv":
      executePrivilegedCommand(dev, trimmed);
      break;
    case "config":
      handleGlobalConfigMode(dev, tokens);
      break;
    case "config-if":
    case "config-if-range":
      handleInterfaceConfigMode(dev, tokens);
      break;
    case "config-vlan":
      handleVlanConfigMode(dev, tokens);
      break;
  }
}

function handleUserMode(dev, tokens) {
  var cmd = tokens.at(0).toLowerCase();
  if (cmd === "en" || cmd === "enable") {
    dev.mode = "priv";
  } else {
    printLine("% Invalid input detected at '^' marker.", "line-error");
  }
}

function executePrivilegedCommand(dev, rawSubCmd) {
  var tokens = rawSubCmd.trim().split(/\s+/);
  var cmd = tokens.at(0).toLowerCase();
  var full = tokens.join(" ").toLowerCase();

  if (cmd === "disable" || cmd === "exit") {
    if (dev.mode === "priv") dev.mode = "user";
    return;
  }

  if (
    (cmd === "conf" || cmd === "configure") &&
    tokens.at(1) &&
    tokens.at(1).toLowerCase().startsWith("t")
  ) {
    dev.mode = "config";
    printLine("Enter configuration commands, one per line.  End with CNTL/Z.");
    return;
  }

  if (
    full.startsWith("copy run") ||
    full === "wr" ||
    full === "write" ||
    full === "write memory"
  ) {
    dev.startupConfig = JSON.parse(
      JSON.stringify({
        hostname: dev.hostname,
        interfaces: dev.interfaces,
        vlans: dev.vlans || null
      })
    );
    printLine("Destination filename [startup-config]? ");
    printLine("Building configuration...");
    printLine("[OK]", "line-success");
    return;
  }

  if (cmd === "sh" || cmd === "show") {
    var arg1 = (tokens.at(1) || "").toLowerCase();
    var arg2 = (tokens.at(2) || "").toLowerCase();

    if (arg1.startsWith("run")) {
      showRunningConfig(dev);
      return;
    }

    if (arg1 === "ip" && arg2.startsWith("int")) {
      showIpInterfaceBrief(dev);
      return;
    }

    if (dev.type === "switch" && arg1 === "vlan") {
      showVlanBrief(dev);
      return;
    }

    if (dev.type === "switch" && arg1.startsWith("int") && arg2.startsWith("stat")) {
      showInterfacesStatus(dev);
      return;
    }
        if (dev.type === "switch" && arg1.startsWith("int") && arg2.startsWith("tr")) {
      showInterfacesTrunk(dev);
      return;
    }

  }

  printLine("% Invalid input detected at '^' marker.", "line-error");
}

function handleGlobalConfigMode(dev, tokens) {
  var cmd = tokens.at(0).toLowerCase();

  if (cmd === "exit" || cmd === "end") {
    dev.mode = "priv";
    return;
  }

  if (cmd === "hostname" && tokens.at(1)) {
    dev.hostname = tokens.at(1);
    return;
  }
  if (cmd === "int" || cmd === "interface") {
    if (!tokens.at(1)) {
      printLine("% Incomplete command.", "line-error");
      return;
    }

    if (tokens.at(1).toLowerCase() === "range") {
      if (dev.type !== "switch") {
        printLine("% Invalid input detected at '^' marker.", "line-error");
        return;
      }
      var rangeStr = tokens.slice(2).join(" ");
      var list = parseInterfaceRange(dev, rangeStr);
      if (!list) {
        printLine("% Invalid interface range.", "line-error");
        return;
      }
      dev.selectedInterfaces = list;
      dev.mode = "config-if-range";
      return;
    }

    var intName = normalizeInterfaceName(tokens.slice(1).join(" "));
        if (intName && dev.type === "router" && intName.indexOf(".") !== -1 && !dev.interfaces.hasOwnProperty(intName)) {
      var parentIf = intName.split(".").at(0);
      if (dev.interfaces.hasOwnProperty(parentIf)) {
        dev.interfaces[intName] = {
          short: intName.replace("GigabitEthernet", "Gi").replace("FastEthernet", "Fa"),
          ip: "unassigned",
          mask: "",
          dot1q: null,
          status: dev.interfaces[parentIf].status,
          protocol: dev.interfaces[parentIf].protocol
        };
      }
    }

    if (!intName || !dev.interfaces.hasOwnProperty(intName)) {
      printLine("% Invalid interface type and number.", "line-error");
      return;
    }

    dev.selectedInterfaces = new Array(intName);
    dev.mode = "config-if";
    return;
  }

  if (cmd === "vlan") {
    if (dev.type !== "switch") {
      printLine("% Invalid input detected at '^' marker.", "line-error");
      return;
    }
    var vlanId = parseInt(tokens.at(1), 10);
    if (isNaN(vlanId) || vlanId < 1 || vlanId > 4094) {
      printLine("% Invalid VLAN ID (1-4094).", "line-error");
      return;
    }
    if (isDefaultVlan(vlanId)) {
      printLine("% Default VLAN " + vlanId + " cannot be modified.", "line-error");
      return;
    }

    if (!dev.vlans.hasOwnProperty(vlanId)) {
      var padded = String(vlanId).padStart(4, "0");
      dev.vlans[vlanId] = { name: "VLAN" + padded, status: "active" };
    }
    dev.selectedVlan = vlanId;
    dev.mode = "config-vlan";
    return;
  }

  if (cmd === "no" && tokens.at(1) && tokens.at(1).toLowerCase() === "vlan") {
    if (dev.type !== "switch") {
      printLine("% Invalid input detected at '^' marker.", "line-error");
      return;
    }
    var delVlanId = parseInt(tokens.at(2), 10);
    if (isDefaultVlan(delVlanId)) {
      printLine("% Default VLAN " + delVlanId + " may not be deleted.", "line-error");
      return;
    }
    if (dev.vlans.hasOwnProperty(delVlanId)) {
      delete dev.vlans[delVlanId];
    }
    return;
  }

  printLine("% Invalid input detected at '^' marker.", "line-error");
}

function handleVlanConfigMode(dev, tokens) {
  var cmd = tokens.at(0).toLowerCase();

  if (cmd === "exit") {
    dev.selectedVlan = null;
    dev.mode = "config";
    return;
  }

  if (cmd === "end") {
    dev.selectedVlan = null;
    dev.mode = "priv";
    return;
  }

  if (cmd === "name" && tokens.at(1)) {
    dev.vlans[dev.selectedVlan].name = tokens.at(1);
    return;
  }

  if (cmd === "vlan" && tokens.at(1)) {
    handleGlobalConfigMode(dev, tokens);
    return;
  }

  printLine("% Invalid input detected at '^' marker.", "line-error");
}

function handleInterfaceConfigMode(dev, tokens) {
  var cmd = tokens.at(0).toLowerCase();

  if (cmd === "exit") {
    dev.selectedInterfaces = new Array();
    dev.mode = "config";
    return;
  }

  if (cmd === "end") {
    dev.selectedInterfaces = new Array();
    dev.mode = "priv";
    return;
  }

  if (dev.type === "router" && cmd === "ip" && tokens.at(1) && tokens.at(1).toLowerCase().startsWith("add")) {
    var ip = tokens.at(2);
    var mask = tokens.at(3);
    if (!ip || !mask) {
      printLine("% Incomplete command.", "line-error");
      return;
    }
    dev.selectedInterfaces.forEach(function (intName) {
      dev.interfaces[intName].ip = ip;
      dev.interfaces[intName].mask = mask;
    });
    return;
  }
  if (dev.type === "router" && cmd.startsWith("enc") && tokens.at(1) && tokens.at(1).toLowerCase().startsWith("dot1q") && tokens.at(2)) {
    var dot1qVlan = parseInt(tokens.at(2), 10);
    if (isNaN(dot1qVlan) || dot1qVlan < 1 || dot1qVlan > 4094) {
      printLine("% Invalid VLAN ID.", "line-error");
      return;
    }
    dev.selectedInterfaces.forEach(function (intName) {
      if (intName.indexOf(".") === -1) {
        printLine("% Command only valid on subinterfaces.", "line-error");
        return;
      }
      dev.interfaces[intName].dot1q = dot1qVlan;
    });
    return;
  }

  if (cmd === "no" && tokens.at(1) && tokens.at(1).toLowerCase().startsWith("shut")) {
    dev.selectedInterfaces.forEach(function (intName) {
      var iface = dev.interfaces[intName];
      if (iface.status === "administratively down") {
        iface.status = "up";
        iface.protocol = "up";
        printLine("%LINK-3-UPDOWN: Interface " + intName + ", changed state to up", "line-syslog");
        printLine("%LINEPROTO-5-UPDOWN: Line protocol on Interface " + intName + ", changed state to up", "line-syslog");
      }
    });
    return;
  }

  if (cmd.startsWith("shut")) {
    dev.selectedInterfaces.forEach(function (intName) {
      var iface = dev.interfaces[intName];
      if (iface.status !== "administratively down") {
        iface.status = "administratively down";
        iface.protocol = "down";
        printLine("%LINK-5-CHANGED: Interface " + intName + ", changed state to administratively down", "line-syslog");
        printLine("%LINEPROTO-5-UPDOWN: Line protocol on Interface " + intName + ", changed state to down", "line-syslog");
      }
    });
    return;
  }

  if (dev.type === "switch" && (cmd === "sw" || cmd === "switchport")) {
    var sub1 = (tokens.at(1) || "").toLowerCase();
    var sub2 = (tokens.at(2) || "").toLowerCase();

    if (sub1 === "mode" && (sub2 === "access" || sub2 === "trunk")) {
      dev.selectedInterfaces.forEach(function (intName) {
        dev.interfaces[intName].mode = sub2;
      });
      return;
    }

    if (sub1 === "access" && sub2 === "vlan" && tokens.at(3)) {
      var vlanId = parseInt(tokens.at(3), 10);
      if (isNaN(vlanId) || vlanId < 1 || vlanId > 4094) {
        printLine("% Invalid VLAN ID.", "line-error");
        return;
      }

      if (!dev.vlans.hasOwnProperty(vlanId)) {
        var padded = String(vlanId).padStart(4, "0");
        dev.vlans[vlanId] = { name: "VLAN" + padded, status: "active" };
        printLine("% Access VLAN does not exist. Creating vlan " + vlanId, "line-syslog");
      }

      dev.selectedInterfaces.forEach(function (intName) {
        dev.interfaces[intName].vlan = vlanId;
      });
      return;
    }
        if (sub1 === "trunk" && sub2 === "native" && tokens.at(3) === "vlan" && tokens.at(4)) {
      var natVlan = parseInt(tokens.at(4), 10);
      if (isNaN(natVlan) || natVlan < 1 || natVlan > 4094) {
        printLine("% Invalid VLAN ID.", "line-error");
        return;
      }
      dev.selectedInterfaces.forEach(function (intName) {
        dev.interfaces[intName].nativeVlan = natVlan;
      });
      return;
    }

    if (sub1 === "trunk" && sub2 === "allowed" && tokens.at(3) === "vlan" && tokens.at(4)) {
      var allowedList = tokens.slice(4).join("");
      dev.selectedInterfaces.forEach(function (intName) {
        dev.interfaces[intName].allowedVlans = allowedList;
      });
      return;
    }
    }
-


  printLine("% Invalid input detected at '^' marker.", "line-error");
}

// ==========================================
// Show Command Formatters
// ==========================================

function showIpInterfaceBrief(dev) {
  printLine("Interface              IP-Address      OK? Method Status                Protocol");
  Object.keys(dev.interfaces).forEach(function (name) {
    var data = dev.interfaces[name];
    var ip = data.ip || "unassigned";
    var method = ip === "unassigned" ? "unset" : "manual";
    var col1 = name.padEnd(23);
    var col2 = ip.padEnd(16);
    var col3 = "YES ";
    var col4 = method.padEnd(7);
    var col5 = data.status.padEnd(22);
    printLine(col1 + col2 + col3 + col4 + col5 + data.protocol);
  });
}

function showVlanBrief(dev) {
  printLine("");
  printLine("VLAN Name                             Status    Ports");
  printLine("---- -------------------------------- --------- -------------------------------");

  var sortedVlanIds = Object.keys(dev.vlans)
    .map(Number)
    .sort(function (a, b) {
      return a - b;
    });

  sortedVlanIds.forEach(function (vlanId) {
    var vlan = dev.vlans[vlanId];
    var assignedPorts = Object.values(dev.interfaces)
      .filter(function (iface) {
        return iface.vlan === vlanId && iface.mode !== "trunk";
      })
      .map(function (iface) {
        return iface.short;
      });

    var idCol = String(vlanId).padEnd(5);
    var nameCol = vlan.name.padEnd(33);
    var statusCol = vlan.status.padEnd(10);

    if (assignedPorts.length === 0) {
      printLine(idCol + nameCol + statusCol);
    } else {
      for (var i = 0; i < assignedPorts.length; i += 4) {
        var chunk = assignedPorts.slice(i, i + 4).join(", ");
        if (i === 0) {
          printLine(idCol + nameCol + statusCol + chunk);
        } else {
          printLine("".padEnd(48) + chunk);
        }
      }
    }
  });
  printLine("");
}

function showInterfacesStatus(dev) {
  printLine("");
  printLine("Port      Name               Status       Vlan       Duplex  Speed Type");
  Object.values(dev.interfaces).forEach(function (iface) {
    var port = iface.short.padEnd(10);
    var name = "".padEnd(19);
    var status = (iface.status === "up" ? "connected" : "disabled").padEnd(13);
    var vlan = (iface.mode === "trunk" ? "trunk" : String(iface.vlan)).padEnd(11);
    printLine(port + name + status + vlan + "a-full  a-100 10/100BaseTX");
  });
  printLine("");
}
function showInterfacesTrunk(dev) {
  var trunks = Object.values(dev.interfaces).filter(function (iface) {
    return iface.mode === "trunk";
  });

  if (trunks.length === 0) {
    printLine("");
    return;
  }

  printLine("");
  printLine("Port        Mode             Encapsulation  Status        Native vlan");
  trunks.forEach(function (iface) {
    var port = iface.short.padEnd(12);
    var mode = "on".padEnd(17);
    var encap = "802.1q".padEnd(15);
    var status = (iface.status === "up" ? "trunking" : "not-trunking").padEnd(14);
    printLine(port + mode + encap + status + iface.nativeVlan);
  });

  printLine("");
  printLine("Port        Vlans allowed on trunk");
  trunks.forEach(function (iface) {
    var allowed = iface.allowedVlans === "all" ? "1-4094" : iface.allowedVlans;
    printLine(iface.short.padEnd(12) + allowed);
  });
  printLine("");
}

function showRunningConfig(dev) {
  printLine("Building configuration...");
  printLine("");
  printLine("Current configuration :");
  printLine("!");
  printLine("hostname " + dev.hostname);
  printLine("!");

  Object.keys(dev.interfaces).forEach(function (name) {
    var data = dev.interfaces[name];
    printLine("interface " + name);
    if (dev.type === "router") {
      if (data.ip !== "unassigned") {
        printLine(" ip address " + data.ip + " " + data.mask);
      } else {
        printLine(" no ip address");
      }
      if (data.status === "administratively down") {
        printLine(" shutdown");
      }
    } else {
      if (data.mode === "access") {
        printLine(" switchport mode access");
      } else if (data.mode === "trunk") {
        printLine(" switchport mode trunk");
      }
      if (data.vlan !== 1) {
        printLine(" switchport access vlan " + data.vlan);
      }
      if (data.status === "administratively down") {
        printLine(" shutdown");
      }
    }
    printLine("!");
  });

  printLine("end");
}

function showHelp(dev) {
  var lines = new Array();

  if (dev.mode === "user") {
    lines.push("enable  - Turn on privileged commands");
  } else if (dev.mode === "priv") {
    lines.push("configure terminal  - Enter configuration mode");
    lines.push("show running-config - Show current operating configuration");
    lines.push("show ip interface brief - Brief summary of IP status");
    if (dev.type === "switch") {
      lines.push("show vlan brief     - VTP VLAN status in brief");
      lines.push("show interfaces status - Display interface status");
    }
    lines.push("copy running-config startup-config - Save configuration");
  } else if (dev.mode === "config") {
    lines.push("hostname <name>     - Set system's network name");
    lines.push("interface <if>      - Select an interface to configure");
    if (dev.type === "switch") {
      lines.push("interface range <if-range> - Select a range of interfaces");
      lines.push("vlan <1-4094>       - VTP VLAN configuration");
    }
    lines.push("exit                - Exit from configure mode");
  } else if (dev.mode === "config-vlan") {
    lines.push("name <word>         - Ascii name of the VLAN");
    lines.push("exit                - Apply changes and exit");
  } else if (dev.mode === "config-if" || dev.mode === "config-if-range") {
    if (dev.type === "router") {
      lines.push("ip address <ip> <mask> - Set the IP address of an interface");
    } else {
      lines.push("switchport mode access - Set trunking mode to ACCESS unconditionally");
      lines.push("switchport access vlan <1-4094> - Set VLAN when interface is in access mode");
    }
    lines.push("shutdown / no shutdown - Shutdown or enable the selected interface");
    lines.push("exit                - Exit from interface configuration mode");
  }

  lines.forEach(function (line) {
    printLine("  " + line, "line-info");
  });
}

// ==========================================
// Keyboard Input & Command History
// ==========================================

inputEl.addEventListener("keydown", function (e) {
  var dev = getDev();

  if (e.key === "Enter") {
    var val = inputEl.value;
    inputEl.value = "";
    handleCommand(val);
    updateUI();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (dev.historyIndex > 0) {
      dev.historyIndex--;
      inputEl.value = dev.history.at(dev.historyIndex);
    }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (dev.historyIndex < dev.history.length - 1) {
      dev.historyIndex++;
      inputEl.value = dev.history.at(dev.historyIndex);
    } else {
      dev.historyIndex = dev.history.length;
      inputEl.value = "";
    }
  }
});

// Initialize
updateUI();

