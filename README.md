# CCNA Network Simulator (PWA)

An interactive, browser-based **CCNA Network Simulator, NetOps Ticket Trainer & Custom Topology Sandbox** built with pure HTML, CSS, and JavaScript. Designed as an installable **Progressive Web App (PWA)** for both Windows desktop and iPhone Safari, complete with offline support, mouse/touch drag-and-drop topology builder, edge-snapped SVG cabling with floating port badges, animated packet traversal, and 12 auto-graded lab modes.

- **Live App (PWA):** [https://github.io](https://github.io)
- **Source Code:** [https://github.com](https://github.com)

## Key Features

- **Multi-Device CLI Engine:** Switch seamlessly across Routers, Layer-2 Switches, PCs, and Servers with independent command histories (`↑`/`↓`), `Tab` auto-completion, multi-line paste support, `?` context help, and authentic IOS mode transitions (`>`, `#`, `(config)#`, `(config-if)#`, `(config-subif)#`, `(config-if-range)#`, `(config-vlan)#`, `(config-router)#`, `(dhcp-config)#`).
- **Custom Lab Builder & Drag-and-Drop Sandbox:** Add unlimited devices (`+ Router`, `+ Switch`, `+ PC`, `+ Server`), rename any device (`Rename`), remove nodes (`- Del Device`), and drag devices smoothly across the blueprint grid (mouse & touch) with live edge-snapped SVG cables and port pill badges.
- **Interactive Visual Cabling & Packet Engine:** Wire Straight-Through and Crossover links via a 4-column Port Picker modal with live green/red Layer-1 LEDs, or use **Auto-Wire Lab** and **Reset Lab**. End-to-end ICMP `ping` validates VLANs, trunks, static routes, OSPF, DHCP, ACLs, and PAT overload with animated packet hops.
- **Smart Hints & Exact Command Walkthroughs:** Stuck on a lab? Use **Need a Hint?** for context-aware CCNA tips or **Show Exact Commands** for step-by-step CLI guidance.
- **Offline PWA, Browser Save & JSON Export/Import:** Save/load progress via `localStorage`, export/import custom topologies as `.json` files, or install as a standalone app on Windows (Chrome/Edge) and iPhone (Safari Home Screen).

## Included CCNA Missions & NetOps Career Tickets

| Level / Lab | Title | Core CCNA Topics & Topology |
| :--- | :--- | :--- |
| **Mission 01** | Router-on-a-Stick | VLANs (`10` & `20`), access ports, 802.1Q trunking, router subinterfaces (`dot1Q`), inter-VLAN routing |
| **Mission 02** | Static Routing | Dual-uplink topology, dedicated access uplinks, `ip route` static routing |
| **Mission 03** | OSPF Single-Area Routing | `router ospf 1`, `router-id`, wildcard masks (`area 0`), `passive-interface`, `show ip ospf` |
| **Mission 04** | DHCP Server & Relay | `ip dhcp excluded-address`, `ip dhcp pool`, `ip helper-address`, `ipconfig /renew`, DORA animation |
| **Mission 05** | ACL Security | Standard (`1-99`) & Extended (`100-199`) ACLs, `ip access-group in/out`, hit counters, packet filtering |
| **Mission 06** | NAT / PAT Overload | `ip nat inside/outside`, `ip nat inside source list ... interface ... overload`, `show ip nat translations` |
| **Mission 07** | Switch Port & Trunk Security | `switchport port-security`, `maximum`, `mac-address sticky`, `violation shutdown/restrict`, native & allowed VLAN hardening |
| **Ticket #101** | Office Move Outage (5 Devices) | `HQ-RTR`, `Office-SW`, `Sales-PC`, `HR-PC`, `File-Srv` — multi-VLAN segmentation & Router-on-a-Stick troubleshooting |
| **Ticket #102** | Branch OSPF WAN (6 Devices) | `Branch-RTR` ↔ `HQ-Core-RTR` (`10.255.0.0/30` Crossover WAN), OSPFv2 Area 0 multi-router reachability |
| **Ticket #103** | Hospital ACL & NAT Security (6 Devices) | `Edge-RTR`, `Core-SW`, `Nurse-PC`, `Guest-PC`, `EHR-Srv`, `ISP-Srv` — Extended ACL `101` isolation + PAT overload |
| **Daily Challenge** | Randomized CCNA Scenario | Dynamic randomized VLAN IDs and `/24` subnets on every launch |
| **Sandbox Mode** | Custom Lab Builder | Unlimited custom topologies with `+ Router`, `+ Switch`, `+ PC`, `+ Server`, `Rename`, and JSON Export/Import |

## Tech Stack & Architecture

- **Frontend:** Vanilla HTML5, CSS3 (Enterprise Dark NOC Pro responsive split layout), and ES5-compatible JavaScript (`index.html`, `style.css`, `app.js`) with zero external frameworks or build steps.
- **PWA & Offline Engine:** Web App Manifest (`manifest.json`) + Network-First Service Worker (`sw.js`) for instant updates and offline lab practice.

## How to Run or Install

1. **Web / PWA:** Open [https://github.io](https://github.io) in Chrome/Edge (Windows) or Safari (iPhone) and select **Install App** / **Add to Home Screen**.
2. **Local:** Clone or download this repository and open `index.html` in any modern browser.
