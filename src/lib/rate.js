import axios from 'axios';

export async function usdIdr(req, res) {
  const get = async url => (await axios.get(url, {
    timeout: 4000, headers: {'User-Agent':'Mozilla/5.0'}
  })).data;
  const send = (price, time, source, history = []) => {
    if (!(Number.isFinite(price) && price > 0 && Number.isFinite(time) && time > 0)) throw Error();
    res.set('Cache-Control','public, max-age=15, s-maxage=45').json({price,time,source,history});
  };
  try {
    const data = await get('https://query1.finance.yahoo.com/v8/finance/chart/IDR=X?interval=5m&range=5d');
    const {meta, timestamp = [], indicators} = data.chart.result[0];
    const closes = indicators?.quote?.[0]?.close || [];
    const history = timestamp.map((t,i) => [t,closes[i]])
      .filter(([t,p]) => Number.isFinite(t) && t < meta.regularMarketTime && Number.isFinite(p) && p > 0);
    history.push([meta.regularMarketTime, meta.regularMarketPrice]);
    if (meta.currency !== 'IDR' || meta.symbol !== 'IDR=X') throw Error();
    send(meta.regularMarketPrice, meta.regularMarketTime, 'Yahoo Finance', history);
  } catch {
    try {
      const data = await get('https://open.er-api.com/v6/latest/USD');
      send(data.rates.IDR, data.time_last_update_unix, 'ExchangeRate-API · daily');
    } catch {
      res.status(503).json({error:'Quote unavailable'});
    }
  }
}
