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
  <div class="section">
  <p class="kicker">2 · Vital signs</p>
  <h2>What is a normal day?</h2>
</div>
{% include normal_day.html %}

    <div class="panel placeholder">
      <p class="owner">To write · Laure (+ Beth for weather)</p>
      <p class="muted">
        Zoom on the heart: the normal heartbeat, then the organs that
        make it beat faster or slower (calendar, weather), and the model.
      </p>
    </div>

  <!-- Beth's weather analysis -->
  {% include rq1.html %}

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
      <span class="part">Weather · NOAA</span>
      <p>To write · Beth: where the storm reports come from and how they were prepared.</p>
    </div>
    <div class="record todo">
      <span class="part">Calendar</span>
      <p>To write · Laure: holidays, school breaks and other calendar days.</p>
    </div>
    <div class="record">
      <span class="part">Events</span>
      <p>1,931 event-days in 2022–2025. Home games of the 7 teams (Cubs, White Sox, Bears, Fire, Bulls, Blackhawks, Sky) from the MLB and ESPN schedules; concerts in clubs and theatres from Showspace, placed on the map from their venue's address; festivals, races, parades, stadium concerts, protests and the Democratic National Convention collected by hand from news and official sites, with one source per event. The routes of races and parades come from their official route maps (38 sources), with the neighbourhoods they cross.</p>
      <a class="source-link" href="https://statsapi.mlb.com" target="_blank" rel="noopener">MLB Stats API ↗</a> · <a class="source-link" href="https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/chi/schedule" target="_blank" rel="noopener">ESPN API (Bulls) ↗</a> · <a class="source-link" href="https://showspace.org" target="_blank" rel="noopener">Showspace ↗</a>
    </div>
  </div>
</section>
