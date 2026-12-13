---
layout: story
permalink: /
---

{% include intro.html %}

{% include data.html %}

<!-- 1. DATA, continued: medical history (Sophie + Gresi) -->
<section class="section" id="events">
  <p class="kicker">Medical history</p>
  <h2>What happened to the patient</h2>
  {% include events.html %}
  <div class="panel">
    <p class="lead">We now know who the patient is, how its records were made, where we listen to it, and what has happened to it. Next, we take its pulse: what does a normal day look like, and what makes the heart beat faster or slower?</p>
  </div>
</section>

<!-- 2. RQ1 (Laure + Beth) -->
<section id="rq1">

  <!-- Laure's section -->
  <div class="section" style="padding-bottom:0">
    <p class="kicker">2 · Vital signs</p>
    <h2>What is a normal day?</h2>
  </div>
  {% include normal_day.html %}
  {% include rq1.html %}
  {% include normal_day_b.html %}
  {% include rq1_b.html %}
  {% include normal_day_cells.html %}

</section>

<!-- 3. RQ2 (Jeanne) -->
{% include rq2.html %}

<!-- 4. RQ3/4 (Sophie + Gresi) -->
{% include rq3.html %}

<!-- 5. Conclusion -->
<section class="section" id="conclusion">
  <p class="kicker">5 · The medical report</p>
  <h2>Diagnosis</h2>
  <div class="panel placeholder">
    <p class="owner">To write · Beth + Jeanne</p>
    <p class="muted">What bikes can and can't tell us, limits, why it matters.</p>
  </div>
</section>

<!-- 6. Data sources (lab records) -->
<section class="section" id="sources">
  <p class="kicker">Data sources</p>
  <h2>The patient's lab records</h2>
  <div class="panel">
    <div class="record">
      <span class="part">Bike trips · Divvy</span>
      <p>Every trip of Chicago's bike-share system, 2013–2026, published as monthly or quarterly files by Divvy (operated by Lyft for the City of Chicago). We merged 116 files into one format and removed trips under 60 s or over 24 h, test stations and duplicates.</p>
      <a class="source-link" href="https://divvybikes.com/system-data" target="_blank" rel="noopener">About the data (Divvy) ↗</a> · <a class="source-link" href="https://divvy-tripdata.s3.amazonaws.com/index.html" target="_blank" rel="noopener">Raw trip files ↗</a>
    </div>
    <div class="record todo">
      <span class="part">Weather · Open-Meteo · NOAA</span>
      <p>We collected historical weather forecast data for Chicago from the Open-Meteo API. The dataset includes daily weather information from 2022 to 2025, such as temperature, rainfall, snowfall, precipitation, wind speed, daylight duration, and weather codes. We also incorporated records of major weather events in Chicago from the NOAA Storm Events Database for the same period.</p>
      <a class="source-link" href="https://open-meteo.com/en/docs/gfs-api?timezone=America%2FChicago&amp;latitude=41.85&amp;longitude=-87.65&amp;time_mode=time_interval&amp;start_date=2026-01-01&amp;end_date=2026-10-21&amp;api_mode=historical_forecast&amp;hourly=&amp;minutely_15=rain,temperature_2m,snowfall,sunshine_duration,weather_code,is_day&amp;daily=weather_code" target="_blank" rel="noopener">Open-Meteo Historical Forecast API ↗</a> · <a class="source-link" href="https://www.ncei.noaa.gov/access/storm-events-database/search?d=N4IgzgLghhCmAyBLSIBcBtEBJANjxAdgPbIgC6ANCLAG6wERIoYgASUiO5VARrAOaEAIjFhoQAJgAMEgKwBaKQoCMskFXoATEXHHS5ilWqoALDjgBinOACdxygHRSp6kEQIAVE8hEBPNABmUDhgsAC%2BQA" target="_blank" rel="noopener">NOAA Storm Events Database ↗</a>
    </div>
    <div class="record ">
      <span class="part">Calendar</span>
      <p>A calendar of 2022–2025 that we built ourselves, one row per day. Public holidays (US federal and Illinois) come from the Python package <code>holidays</code>. The winter and spring breaks come from the official calendars of Chicago Public Schools (CPS), whose first and last days off we entered by hand for each school year. The days around holidays (the day before, bridge days, long weekends, Thanksgiving week) are computed from these two parts.</p>
      <a class="source-link" href="https://pypi.org/project/holidays/" target="_blank" rel="noopener">Python package holidays ↗</a> · <a class="source-link" href="https://cps.edu/globalassets/cps-pages/calendar/25-26/district-calendar-english_25.26.pdf" target="_blank" rel="noopener">CPS calendar 2025–26 ↗</a> · <a class="source-link" href="https://www.cps.edu/globalassets/cps-pages/calendar/cps-2023-2024-calendar_english-1.pdf" target="_blank" rel="noopener">CPS calendar 2023–24 ↗</a> · <a class="source-link" href="https://www.cps.edu/globalassets/cps-pages/calendar/cps-2022-2023-calendar-english.pdf" target="_blank" rel="noopener">CPS calendar 2022–23 ↗</a>
    </div>
    <div class="record">
      <span class="part">Events</span>
      <p>1,931 event-days in 2022–2025. Home games of the 7 teams (Cubs, White Sox, Bears, Fire, Bulls, Blackhawks, Sky) from the MLB and ESPN schedules; concerts in clubs and theatres from Showspace, placed on the map from their venue's address; festivals, races, parades, stadium concerts, protests and the Democratic National Convention collected by hand from news and official sites, with one source per event. The routes of races and parades come from their official route maps (38 sources), with the neighbourhoods they cross.</p>
      <a class="source-link" href="https://statsapi.mlb.com" target="_blank" rel="noopener">MLB Stats API ↗</a> · <a class="source-link" href="https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/chi/schedule" target="_blank" rel="noopener">ESPN API (Bulls) ↗</a> · <a class="source-link" href="https://showspace.org" target="_blank" rel="noopener">Showspace ↗</a>
    </div>
  </div>
</section>
