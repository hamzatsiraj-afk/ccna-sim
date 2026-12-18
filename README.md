# CCNA Network Simulator (PWA)

An interactive, browser-based **CCNA Network Simulator & CLI Lab Trainer** built with pure HTML, CSS, and JavaScript. Designed as an installable **Progressive Web App (PWA)** for both Windows desktop and iPhone Safari, complete with offline support, visual topology cabling, animated packet traversal, and 7 auto-graded CCNA lab missions.

- **Live App (PWA):** [https://github.io](https://github.io)
- **Source Code:** [https://github.com](https://github.com)
## Key Features
## Included CCNA Lab Missions

| Mission | Title | Core CCNA Topics Covered |
| :--- | :--- | :--- |
| **Mission 01** | Router-on-a-Stick | VLANs (`10` & `20`), access ports, 802.1Q trunking, router subinterfaces (`dot1Q`), inter-VLAN routing |
| **Mission 02** | Static Routing | Dual-uplink topology, dedicated access uplinks, `ip route` static routing |
| **Mission 03** | OSPF Single-Area Routing | `router ospf 1`, `router-id`, wildcard masks (`area 0`), `passive-interface`, `show ip ospf` |
| **Mission 04** | DHCP Server & Relay | `ip dhcp excluded-address`, `ip dhcp pool`, `ip helper-address`, `ipconfig /renew`, DORA animation |
| **Mission 05** | ACL Security | Standard (`1-99`) & Extended (`100-199`) ACLs, `ip access-group in/out`, hit counters, packet filtering |
| **Mission 06** | NAT / PAT Overload | `ip nat inside/outside`, `ip nat inside source list ... interface ... overload`, `show ip nat translations` |
| **Mission 07** | Switch Port & Trunk Security | `switchport port-security`, `maximum`, `mac-address sticky`, `violation shutdown/restrict`, native & allowed VLAN hardening |

## Tech Stack & Architecture

- **Frontend:** Vanilla HTML5, CSS3 (GitHub-dark responsive split layout), and ES5/ES6 JavaScript (`index.html`, `style.css`, `app.js`) with zero external frameworks or build steps.
- **PWA & Offline Engine:** Web App Manifest (`manifest.json`) + Network-First Service Worker (`sw.js`) for instant updates and offline lab practice.

## How to Run or Install

1. **Web / PWA:** Open [https://github.io](https://github.io) in Chrome/Edge (Windows) or Safari (iPhone) and select **Install App** / **Add to Home Screen**.
2. **Local:** Clone or download this repository and open `index.html` in any modern browser.

- **Multi-Device CLI Engine:** Switch seamlessly between `R1` (Router), `SW1` (Layer-2 Switch), `PC1`, and `PC2` with independent command histories (`↑`/`↓`), `Tab` auto-completion, `?` context help, and realistic IOS mode transitions (`>`, `#`, `(config)#`, `(config-if)#`, `(config-subif)#`, `(config-if-range)#`, `(config-vlan)#`, `(config-router)#`, `(dhcp-config)#`).
- **Interactive Visual Topology & Cabling:** Wire devices using Straight-Through and Crossover cables via a 4-column Port Picker modal with live green/red Layer-1 link status LEDs, or use **Auto-Wire Lab** and **Reset Lab** for fast lab setup.
- **Animated Layer-2 & Layer-3 Packet Engine:** End-to-end ICMP `ping` validates Layer-1 link states, VLAN isolation, 802.1Q trunking, static routes, OSPF, DHCP leases, ACL filtering, and PAT overload—drawing glowing packet animations across hops (`PC -> SW1 -> R1 -> SW1 -> PC`) or dropping red packets on misconfigurations.
- **7 Auto-Graded CCNA Lab Missions:** Real-time objective tracking (`0/6` or `0/7` up to `100%`) with automatic verification and a completion banner.
- **Offline PWA & Save/Load Persistence:** Save and restore lab progress via `localStorage`, or install as a standalone app on Windows (Chrome/Edge) and iPhone (Safari Home Screen) with full offline caching.

