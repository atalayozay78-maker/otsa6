export function buildGridMarkers(chart, gridLevels = []) {
  if (!gridLevels.length) return;

  const firstTime = chart.timeScale().getVisibleRange()?.from ?? 1700000000;
  const lastTime = chart.timeScale().getVisibleRange()?.to ?? firstTime + 60;

  gridLevels.forEach((lvl) => {
    const line = chart.addLineSeries({
      color: `rgba(255, 255, 0, ${lvl.intensity ?? 0.5})`,
      lineWidth: 1,
      priceLineVisible: false,
    });

    line.setData([
      { time: firstTime, value: lvl.price },
      { time: lastTime, value: lvl.price }
    ]);
  });
}



