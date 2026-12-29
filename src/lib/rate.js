import axios from 'axios';

export async function usdIdr(req, res) {
  const get = async url => (await axios.get(url, {
    timeout: 4000, headers: {'User-Agent':'Mozilla/5.0'}
  })).data;
  const send = (price, time, source) => {
    if (!(Number.isFinite(price) && price > 0 && Number.isFinite(time) && time > 0)) throw Error();
    res.set('Cache-Control','public, max-age=15, s-maxage=45').json({price,time,source});
  };
  try {
    const data = await get('https://query1.finance.yahoo.com/v8/finance/chart/IDR=X?interval=1m&range=1d');
    const meta = data.chart.result[0].meta;
    if (meta.currency !== 'IDR' || meta.symbol !== 'IDR=X') throw Error();
    send(meta.regularMarketPrice, meta.regularMarketTime, 'Yahoo Finance');
  } catch {
    try {
      const data = await get('https://open.er-api.com/v6/latest/USD');
      send(data.rates.IDR, data.time_last_update_unix, 'ExchangeRate-API · daily');
    } catch {
      res.status(503).json({error:'Quote unavailable'});
    }
  }
}
