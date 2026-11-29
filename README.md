---
layout: default
permalink: /
---

<a id="intro"></a>

# The city's heartbeat

*Bike-share as a social sensor*

Cities have a pulse. Every morning Chicago wakes up, rides to work, rides home, rests on Sunday, slows down in winter and comes alive in summer. Every bike trip is a tiny beat. **Can 57 million of them tell us when the city's heart races, skips a beat, and why?**

## Listening to a city

A city's rhythm is shaped by routines, seasons and weather, and disrupted by the unexpected: storms, festivals, parades, protests. To notice these disruptions, you usually need someone on the ground. But bike-share trips are timestamped and geolocated: every trip records **when** and **where** people moved.

Aggregated over time and space, millions of trips could work as a **distributed sensor** of urban life: first learn what a normal day looks like, then catch the days that look different, find out what happened, and check whether different kinds of events leave different marks on the map.

Our four research questions:

1. **What is normal?** Can we model Chicago's normal bike-share rhythm, and with which factors (season, weekday, weather, holidays)?
2. **What happened?** To what extent can unusual days be linked to real-world events?
3. **Where?** Can the spatial pattern of anomalies distinguish different types of events?
4. **Same type, same trace?** Do events of the same category leave similar patterns?

<a id="data"></a>

## The data

### The trips

We use every trip of Chicago's bike-share system, Divvy: 116 files in 6 formats, from 2013 to 2026. We harmonised them to 14 common columns, placed old trips on the map using Divvy's station files, and removed trips shorter than 60 seconds or longer than 24 hours, test stations, trips outside Chicago and duplicates. **57.3 million trips are kept (98.5 %)**, cleaned with the same rules for every year, so the cleaning itself creates no fake anomalies.

<!-- ![Trips per month, 2013–2026]({{ '/assets/img/trips_per_month.png' | relative_url }}) -->

### Why 2022–2025?

Before 2022, the network grew fast and COVID changed how people rode. Since 2022, yearly trips stay within ±3 %, the mix of members and casual riders and the weekly and seasonal rhythms are stable, and e-bikes replace classic bikes rather than adding trips. A stable period is what we need to define "normal".

### Why 37 neighbourhoods?

Many events are local and vanish in a city-wide total: a baseball game adds about 2 % to the city's trips, but 14 % to its own neighbourhood. Hourly counts are too sparse (92 % of area-hours have fewer than 20 trips), so we count trips **per day and per neighbourhood**. Chicago's 77 community areas are very unequal, so quiet neighbouring areas are merged until each cell has enough trips to be measured every day: **37 cells**.

<!-- ![The 37 cells]({{ '/assets/img/cells_map.png' | relative_url }}) -->

### What happened in the city?

To explain unusual days, we collected what happened, place by place: home games of 7 teams, concerts, festivals, parades, races, protests and the 2024 Democratic Convention, **1,931 event-days in 66 places**, each placed in its cell. Plus the daily weather, storms recorded by NOAA, the holiday and school calendar, and daily train and bus ridership (CTA).

> Events are only used to **explain** anomalies, never to define them.

<!-- ![Where the events are]({{ '/assets/img/events_map.png' | relative_url }}) -->
