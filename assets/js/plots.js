// turn every <div class="plot-frame" data-src="..."> into a window showing that chart file
document.querySelectorAll('.plot-frame').forEach(div => {
  const frame = document.createElement('iframe');
  frame.src = div.dataset.src; //chart file to display
  frame.title = div.closest('figure')?.querySelector('figcaption strong')?.textContent.trim() || 'Interactive chart';
  frame.loading = 'lazy'; // only load it when the reader scrolls near it
    // once the chart has loaded: remove the page margin, then fit the frame to the chart's height
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    doc.body.style.margin = '0';
    const chart = doc.querySelector('.plotly-graph-div');   // the div plotly draws into
    if (!chart) return;
    frame.style.height = chart.offsetHeight + 'px';
    if (frame.clientWidth >= 600 || !chart.layout) return;
    const plotly = frame.contentWindow.Plotly;
    const toolbar = chart.querySelector('.modebar-container');
    if (toolbar) toolbar.hidden = true;
    if (chart.layout.updatemenus?.length) {
      // The dropdown and y-axis already name the series and units.
      const menu = chart.layout.updatemenus[0];
      const dropdown = menu.type !== 'buttons';
      const buttons = menu.buttons.map(button => {
        const [data, {title, ...layout}] = button.args;
        return {...button, args: [data, {...layout, 'title.text': dropdown ? '' : title}]};
      });
      plotly.relayout(chart, {
        'title.text': dropdown ? '' : chart.layout.title.text,
        'title.font.size': 12, 'title.y': .97, 'title.x': .02,
        'margin.l': 52, 'margin.r': 12, 'margin.t': dropdown ? 60 : 88,
        'updatemenus[0].buttons': buttons, 'updatemenus[0].x': .4,
        'updatemenus[0].xanchor': 'center', 'updatemenus[0].y': 1.03,
        'updatemenus[0].yanchor': 'bottom', 'updatemenus[0].font.size': 11,
        'legend.font.size': 10, 'yaxis.title.font.size': 11, 'yaxis.title.standoff': 4
      });
    } else if (chart.layout.annotations?.length) {
      plotly.relayout(chart, {
        'margin.t': 12, 'margin.l': 52, 'margin.b': 78,
        'legend.y': -.12, 'legend.font.size': 10,
        'annotations[0].ax': 0, 'annotations[0].ay': -40,
        'annotations[0].font.size': 10, 'yaxis.title.standoff': 5
      });
    }
  });
  div.appendChild(frame);
});