---
title: data centers are waiting years for power. flexibility is the fix
date: 2026-11-30
description: a plain-english version of my IEEE paper on flexible grid connections, and why a load that agrees to be curtailed a few hours a year can connect far sooner.
draft: true
---

the bottleneck for the next wave of AI is not chips. it is copper and steel: the substations, transformers, and lines that carry power from where it is made to where it is used. a new data center can be designed, financed, and staffed in a year, and then sit in an interconnection queue for five more, waiting for the grid to prove it can serve the load on the worst day of the worst year. my IEEE paper asks a simple question: what if the load agreed not to be at its worst on that day?

<!-- outline — finish from these beats:
1. the firm-connection assumption. the grid sizes every connection for the single worst hour, so a 24/7 load reserves capacity it almost never uses.
2. what a flexible connection is. the load accepts curtailment for a bounded number of hours a year in exchange for connecting against spare, non-firm headroom.
3. the core result. a load willing to flex a small number of hours unlocks a large multiple of hosting capacity on the same wires, with curtailment that stays in the single-digit hours.
4. who pays and who benefits. the utility defers reinforcement, the load connects years sooner, other customers keep their reliability.
5. the product. this is what headroom computes: firm headroom, flex headroom, and the expected curtailment for a given flex budget, per node.
-->
