// turn every <div class="plot-frame" data-src="..."> into a window showing that chart file
document.querySelectorAll('.plot-frame').forEach(div => {
  const frame = document.createElement('iframe');
  frame.src = div.dataset.src; //chart file to display
  frame.loading = 'lazy'; // only load it when the reader scrolls near it
    // once the chart has loaded: remove the page margin, then fit the frame to the chart's height
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    doc.body.style.margin = '0';
    const chart = doc.querySelector('.plotly-graph-div');   // the div plotly draws into
    if (chart) frame.style.height = chart.offsetHeight + 'px';
  });
  div.appendChild(frame);
});