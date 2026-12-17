# Back to the Future of Bubbles - Data Story

This is the repository with the source code of the website for the EPFL CS-401 Applied Data Analysis semester project.

You can visit the datastory [here](https://acolnot.github.io/bubbles-datastory/).

## Set up for contributors

### 1. Prerequisites

Make sure you have **Ruby** and **Bundler** installed on your laptop.

### 2. Clone the Repository

```
git clone git@github.com:acolnot/bubbles-datastory.git  
cd bubbles-datastory
```

### 3. Install Dependencies
```
bundle install
```

## Run the website locally
```
bundle exec jekyll server
```

Local Address:
```
http://127.0.0.1:4000/
```

## Project structure

```
bubbles-datastory/
├── _config.yml          # Jekyll site settings (title, theme, base URL)
├── _includes/
│   └── fig.html         # reusable figure block: image + caption
├── _layouts/
│   └── bttf.html        # custom page layout
├── assets/
│   ├── css/
│   │   └── styles.css   # all site styling (palette, components, timeline)
│   ├── img/             # static images
│   ├── js/
│   │   ├── carousel.js  # arrows to browse card carousels
│   │   ├── crew.js      # opens/closes the crew pull-out tab
│   │   ├── plots.js     # loads interactive Plotly figures
│   │   └── timeline.js  # sticky chapter bar and era timeline
│   └── plots/           # figures exported from the analysis repo
│       ├── intro/
│       ├── detection/
│       ├── comparison/
│       ├── market/
│       └── ml/
├── index.html           # the datastory itself 
├── Gemfile              # Ruby dependencies for Jekyll
├── Gemfile.lock
├── LICENSE
└── README.md
```