# CCNA Lab Sim — Interactive Network Simulator & Cisco IOS CLI Emulator

An interactive, browser-based **CCNA 200-301 Network Topology Simulator & Cisco IOS CLI Emulator** built with pure HTML5, CSS3, and JavaScript, packaged as an installable **Progressive Web App (PWA)** for Windows Desktop and iPhone Safari.

**Live App:** [https://github.io](https://github.io)

---

## Key Features

- **Desktop Side-by-Side Split Layout & Mobile PWA:**
  - Spacious dark-slate blueprint grid canvas on the left with horizontal device medallions, edge-snapped cables, floating port label pills, and mouse/touch drag-and-drop.
  - Compact stacked **Lab Mission Auto-Grader** and **Cisco IOS CLI Terminal** on the right (plus a dedicated full-screen split view on iPhone Safari).
- **Authentic Multi-Mode Cisco IOS & Virtual PC CLI:**
  - Supports `User EXEC (>)`, `Privileged EXEC (#)`, `Global Config ((config)#)`, `Interface`, `Interface Range`, `Subinterface`, `VLAN`, `OSPF Router`, `DHCP Pool`, and `Virtual PC` prompts.
  - Includes `Tab` command auto-completion, `Up/Down` arrow command history, `?` context help, multi-line config paste, and animated Layer-2/Layer-3 packet traversal.
- **Full CCNA Protocol & Verification Support:**
  - **Switching & VLANs:** `vlan`, `name`, `switchport mode access|trunk`, `switchport trunk native|allowed vlan`, `show vlan brief`, `show interfaces trunk`.
  - **Spanning Tree & Layer-2 Discovery:** Real multi-switch STP Root Bridge election (`spanning-tree vlan <id> priority <val>`, `show spanning-tree` with `Root FWD`, `Desg FWD`, and loop-blocking `Altn BLK` port states) + live `show cdp neighbors`.
  - **Switch Security:** `switchport port-security`, `maximum`, `mac-address sticky`, `violation protect|restrict|shutdown`, `show port-security`.
  - **Routing, DHCP, ACLs & NAT:** Static routing (`ip route`), Single-Area OSPFv2 (`router ospf 1`), DHCP Server & Relay (`ip dhcp pool`, `ip helper-address`, `ipconfig /renew`), Standard & Extended ACLs (`access-list`, `ip access-group`), and PAT Overload (`ip nat inside|outside`, `overload`).
- **Custom Sandbox Mode & 1-Click Starter Templates:**
  - Spawn unlimited `+ Router`, `+ Switch`, `+ PC`, and `+ Server` nodes, rename devices, export/import labs as `.json` files, or load 1-click starter topologies (*2-Router OSPF WAN*, *3-Switch Campus*, *Enterprise DMZ*).

---

## Interactive CCNA Labs & Career Tickets (13 Modes)

| Level | Mission / Ticket | Focus Area |
| :--- | :--- | :--- |
| **Level 1: Beginner** | **Mission 01: Router-on-a-Stick** | VLANs 10 & 20, 802.1Q Trunking, Subinterfaces (`Gi0/0.10`, `Gi0/0.20`) |
| **Level 1: Beginner** | **Mission 02: Static Routing** | Dual-uplink Layer-3 routing across subnets |
| **Level 2: Intermediate** | **Mission 03: OSPF Routing** | Single-area OSPFv2 Process 1, Router-ID, Area 0 networks |
| **Level 2: Intermediate** | **Mission 04: DHCP & Relay** | DHCP pools, excluded addresses, `ip helper-address`, `ipconfig /renew` |
| **Level 3: Advanced** | **Mission 05: ACL Security** | Standard & Extended Access Control Lists & packet filtering |
| **Level 3: Advanced** | **Mission 06: NAT / PAT Overload** | Inside/outside NAT interfaces & PAT overload translation |
| **Level 3: Advanced** | **Mission 07: Switch Port & Trunk Security** | Sticky MAC learning, violation modes, native & allowed VLAN hardening |
| **Level 4: Career Tickets** | **Ticket #101: Office Move (5 Devices)** | Multi-VLAN corporate expansion (`Sales`, `HR`, `File-Srv`) |
| **Level 4: Career Tickets** | **Ticket #102: Branch OSPF WAN (6 Devices)** | Multi-router Crossover WAN (`10.255.0.0/30`) & OSPFv2 |
| **Level 4: Career Tickets** | **Ticket #103: Hospital ACL & NAT (6 Devices)** | Extended ACL `101` guest isolation + PAT internet access |
| **Level 4: Career Tickets** | **Ticket #104: Enterprise WAN & Relay (6 Devices)** | Central DHCP server, WAN DHCP relay, & branch port-security |
| **Daily Challenge** | **Daily CCNA Challenge (Randomized)** | Dynamic randomized VLAN IDs and `/24` subnets |
| **Sandbox Mode** | **Custom Lab Builder + Starter Templates** | Free-form topology builder + 1-click multi-device templates |

---

## Install as a Native App (PWA)

- **Windows / Desktop (Chrome or Edge):** Open [https://github.io](https://github.io) and click **Install CCNA Lab Sim** in the address bar.
- **iPhone / iPad (Safari):** Open the live link in Safari, tap **Share**, and select **Add to Home Screen**.
