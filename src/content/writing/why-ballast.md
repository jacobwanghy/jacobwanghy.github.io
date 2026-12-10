---
title: Why we're building Ballast
date: 2026-12-10
description: "curtailment is becoming the path to power, and there's no standard way to measure it."
draft: false
sentenceCase: true
---

To the developers, lenders and engineers reading this,

My name is Jacob Wang. I'm the co-founder and CEO of [Ballast](https://ballastgrid.com). Here's why it exists.

A few months ago my brother Luke and I wrote [a paper](/papers/flexible-connections-hosting-capacity.pdf) about a slightly boring fact. The grid is built for its worst hour. A substation is sized for the hottest afternoon of the year, so for most of the year a lot of its capacity sits idle. We wanted to know how much more load the grid could take if that load agreed to step back during the few bad hours. The answer was: a lot more.

We also found the catch. The way people describe "a little curtailment" hides what it actually means. A cap of 1% of energy sounds tiny. In our data it hid a median of 3,350 hours a year where a site was at risk of being cut.

When we wrote it, it felt like a research question. It doesn't anymore.

Texas now requires new loads of 75 MW and up to be curtailable in a grid emergency. In July, ERCOT told the Texas Senate that about 474 GW of large loads are trying to connect, roughly 90% of them data centers. That's several times the Texas grid's record peak. In June, FERC ordered the six grid operators it oversees to justify or reform how they connect large loads, including service that can be cut. Texas went first. Everyone else is following, in one form or another.

Yesterday I asked someone who has spent her career regulating this whether trading curtailment for a faster connection is here to stay. Her answer was "100% yes." Then she said she didn't know of anyone measuring it for the people actually taking on the load.

That's the gap. Curtailment is becoming the path to power, and there's no standard way to measure it.

Today a site gets picked on a utility's word, a broker's map and a gut feeling. Two sites 1.7 miles apart in South Texas: one was at risk of being cut for 1,411 hours last year, the other for 12. On a map they look the same. A lender financing either one usually gets "minimal curtailment expected" in the sponsor's deck and nothing to check it against.

Ballast measures path to power, cost and curtailment risk for any site, hour by hour, from public grid data, with every number traced to its source. You can explore the free map, shortlist sites in the Ballast App, and choose between finalists with a Diligence Report that replays your exact design against every hour since 2019.

Here's where I think this goes. Before anyone buys a building, someone surveys it. Before anyone commits to a data center site, someone will measure its curtailment risk. It'll just be part of the process, and nobody will remember it wasn't. We want to be the number everyone checks against: developers, lenders and utilities alike.

We're early, and we publish what we've validated and what we haven't. If you build, finance or plan data centers, I hope you'll test Ballast on a site you know well and tell us where it's wrong.

Thank you for being early.

<img src="/signature.svg" alt="Jacob Wang signature" width="240" loading="lazy" style="display:block;margin:24px 0;" />

Jacob Wang\
Co-founder and CEO, Ballast
