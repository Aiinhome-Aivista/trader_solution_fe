/**
 * Index universes for the dashboard, grouped by country.
 *
 * There is no free constituents feed, so every list is maintained by hand and is an approximation:
 * indices marked "(major)" or "(sample)" hold only a subset of the real index. Symbols Yahoo does not
 * recognise are dropped at runtime. Sector labels are ours, not the official classification.
 */

type SectorMap = Record<string, string>

function build(groups: Record<string, string>, suffix = ''): SectorMap {
  const out: SectorMap = {}
  for (const [sector, list] of Object.entries(groups)) for (const t of list.split(' ')) out[t + suffix] = sector
  return out
}

/** Subset of a master map (tickers are written without the exchange suffix). */
function pick(master: SectorMap, tickers: string, suffix = ''): SectorMap {
  const out: SectorMap = {}
  for (const t of tickers.split(' ')) {
    const k = t + suffix
    out[k] = master[k] ?? ''
  }
  return out
}

const union = (...maps: SectorMap[]): SectorMap => Object.assign({}, ...maps)
const only = (m: SectorMap, test: (k: string) => boolean): SectorMap => Object.fromEntries(Object.entries(m).filter(([k]) => test(k)))

export interface IndexUniverse {
  id: string
  country: string
  label: string
  note: string
  sectors: SectorMap // symbol -> sector
}

const make = (id: string, country: string, label: string, note: string, sectors: SectorMap): IndexUniverse => ({ id, country, label, note, sectors })

/* ───────── United States ───────── */
const US = build({
  Technology: 'AAPL MSFT NVDA AVGO ORCL CRM CSCO IBM ACN NOW UBER AMD QCOM TXN INTC AMAT MU LRCX KLAC ADI MRVL NXPI MCHP ON SNPS CDNS ADBE INTU PANW CRWD FTNT WDAY DDOG TEAM ADSK ASML PLTR ZS ROKU ZM OKTA DOCU ETSY',
  Communication: 'GOOGL GOOG META NFLX TMUS CMCSA CHTR TTWO WBD VZ DIS T',
  'Consumer Cyclical': 'AMZN TSLA HD MCD NKE LOW TGT BKNG ABNB MAR ORLY ROST SBUX LULU DASH MELI PDD RIVN LCID',
  'Consumer Defensive': 'WMT COST KO PG PEP MDLZ KDP KHC MNST CCEP',
  Financials: 'JPM V MA BAC WFC C GS MS AXP TRV BLK SCHW SPGI PYPL COIN SOFI BRK-B',
  Healthcare: 'UNH LLY JNJ MRK AMGN GILD VRTX REGN ISRG MRNA BIIB IDXX DXCM GEHC AZN ABBV PFE TMO ABT DHR BMY MDT',
  Energy: 'XOM CVX COP SLB EOG FANG BKR',
  Industrials: 'CAT GE BA HON MMM ADP CTAS PCAR FAST CSX ODFL PAYX CPRT AXON UPS RTX LMT DE UNP',
  Materials: 'LIN SHW APD ECL',
  Utilities: 'NEE AEP EXC XEL CEG SO DUK',
  'Real Estate': 'PLD AMT CSGP',
})

const NDX = pick(US, 'AAPL MSFT NVDA AVGO AMD QCOM TXN INTC AMAT MU LRCX KLAC ADI MRVL NXPI MCHP ON SNPS CDNS ADBE INTU PANW CRWD FTNT WDAY DDOG TEAM ADSK ASML CSCO PLTR ZS GOOGL GOOG META NFLX TMUS CMCSA CHTR TTWO WBD AMZN TSLA BKNG ABNB MAR ORLY ROST SBUX LULU DASH MELI PDD COST PEP MDLZ KDP KHC MNST CCEP AMGN GILD VRTX REGN ISRG MRNA BIIB IDXX DXCM GEHC AZN HON ADP CTAS PCAR FAST CSX ODFL PAYX CPRT AXON PYPL COIN AEP EXC XEL CEG FANG BKR LIN CSGP')
const SP500 = only(US, (k) => !['ASML', 'PDD', 'MELI', 'AZN', 'CCEP', 'ZS', 'TEAM', 'ROKU', 'ZM', 'OKTA', 'DOCU', 'ETSY', 'RIVN', 'LCID', 'SOFI'].includes(k))
const DOW = pick(US, 'AAPL MSFT NVDA CRM CSCO IBM VZ DIS AMZN HD MCD NKE KO PG WMT AXP GS JPM TRV V AMGN JNJ MRK UNH BA CAT HON MMM CVX SHW')
const NASDAQ_COMP = union(NDX, pick(US, 'ROKU ZM OKTA DOCU ETSY RIVN LCID SOFI'))
const NYSE = pick(US, 'JPM BAC WFC C GS MS BLK SCHW V MA XOM CVX COP SLB EOG JNJ PFE ABBV TMO ABT BMY MDT UNH LLY PG KO WMT HD LOW TGT NKE DIS MCD CAT GE BA UNP UPS RTX LMT DE ORCL CRM IBM ACN NOW UBER T VZ NEE SO DUK PLD AMT LIN APD ECL BRK-B')
const RUSSELL = build({
  Technology: 'IONQ SOUN RMBS CALX',
  Healthcare: 'HIMS TGTX KRYS HALO',
  Financials: 'SOFI UPST AFRM MARA RIOT',
  'Consumer Defensive': 'CELH',
  'Consumer Cyclical': 'CROX BOOT',
  Industrials: 'RKLB',
  Energy: 'TALO',
})

/* ───────── India ───────── */
const IN = build({
  Financials: 'HDFCBANK ICICIBANK SBIN KOTAKBANK AXISBANK BAJFINANCE BAJAJFINSV INDUSINDBK SHRIRAMFIN HDFCLIFE SBILIFE BANKBARODA PNB AUBANK FEDERALBNK IDFCFIRSTB BANDHANBNK CHOLAFIN MUTHOOTFIN PFC RECLTD ICICIPRULI ICICIGI CANBK IRFC JIOFIN LICI BAJAJHLDNG',
  Technology: 'TCS INFY HCLTECH WIPRO TECHM PERSISTENT COFORGE MPHASIS OFSS NAUKRI',
  Energy: 'RELIANCE ONGC BPCL COALINDIA IOC GAIL',
  Utilities: 'NTPC POWERGRID TATAPOWER ADANIGREEN ADANIPOWER',
  'Consumer Defensive': 'HINDUNILVR ITC NESTLEIND BRITANNIA TATACONSUM MARICO DABUR GODREJCP COLPAL',
  'Consumer Cyclical': 'MARUTI BAJAJ-AUTO EICHERMOT HEROMOTOCO TITAN ASIANPAINT TRENT TVSMOTOR PAGEIND DMART ETERNAL INDIGO',
  Healthcare: 'SUNPHARMA DRREDDY CIPLA APOLLOHOSP AUROPHARMA LUPIN ALKEM TORNTPHARM',
  Materials: 'TATASTEEL JSWSTEEL HINDALCO ULTRACEMCO GRASIM VEDL PIDILITIND AMBUJACEM SHREECEM',
  Industrials: 'LT ADANIENT ADANIPORTS HAL BEL SIEMENS ABB CUMMINSIND HAVELLS BOSCHLTD VOLTAS',
  Communication: 'BHARTIARTL',
  'Real Estate': 'DLF GODREJPROP',
}, '.NS')

const NIFTY50 = pick(IN, 'HDFCBANK ICICIBANK SBIN KOTAKBANK AXISBANK BAJFINANCE BAJAJFINSV INDUSINDBK SHRIRAMFIN HDFCLIFE SBILIFE TCS INFY HCLTECH WIPRO TECHM RELIANCE ONGC BPCL COALINDIA NTPC POWERGRID HINDUNILVR ITC NESTLEIND BRITANNIA TATACONSUM MARUTI BAJAJ-AUTO EICHERMOT HEROMOTOCO TITAN ASIANPAINT TRENT SUNPHARMA DRREDDY CIPLA APOLLOHOSP TATASTEEL JSWSTEEL HINDALCO ULTRACEMCO GRASIM LT ADANIENT ADANIPORTS BHARTIARTL', '.NS')
const NIFTY_BANK = pick(IN, 'HDFCBANK ICICIBANK SBIN KOTAKBANK AXISBANK INDUSINDBK BANKBARODA PNB AUBANK FEDERALBNK IDFCFIRSTB BANDHANBNK', '.NS')
const NIFTY_IT = pick(IN, 'TCS INFY HCLTECH WIPRO TECHM PERSISTENT COFORGE MPHASIS OFSS', '.NS')
const NIFTY_FIN = pick(IN, 'HDFCBANK ICICIBANK KOTAKBANK AXISBANK SBIN BAJFINANCE BAJAJFINSV SHRIRAMFIN HDFCLIFE SBILIFE CHOLAFIN MUTHOOTFIN PFC RECLTD ICICIPRULI ICICIGI', '.NS')
const NIFTY_NEXT50 = pick(IN, 'DLF HAL BEL IOC GAIL ADANIGREEN ADANIPOWER VEDL PIDILITIND SIEMENS ABB TATAPOWER BAJAJHLDNG INDIGO JIOFIN LICI DMART ETERNAL HAVELLS AMBUJACEM BOSCHLTD CANBK BANKBARODA PNB IRFC SHREECEM TORNTPHARM MARICO DABUR GODREJCP COLPAL ICICIGI NAUKRI', '.NS')
const NIFTY_MID = pick(IN, 'PERSISTENT COFORGE MPHASIS CUMMINSIND TVSMOTOR AUROPHARMA LUPIN ALKEM VOLTAS PAGEIND GODREJPROP FEDERALBNK AUBANK IDFCFIRSTB MUTHOOTFIN CHOLAFIN PFC RECLTD OFSS', '.NS')
const SENSEX = pick(IN, 'RELIANCE HDFCBANK ICICIBANK INFY TCS BHARTIARTL ITC LT SBIN KOTAKBANK AXISBANK HINDUNILVR BAJFINANCE MARUTI SUNPHARMA NTPC POWERGRID TATASTEEL ASIANPAINT TITAN ULTRACEMCO HCLTECH TECHM NESTLEIND INDUSINDBK BAJAJFINSV ADANIPORTS JSWSTEEL', '.NS')
const BSE500 = union(NIFTY50, NIFTY_NEXT50, NIFTY_MID)

/* ───────── United Kingdom ───────── */
const UK = build({
  Financials: 'HSBA BARC LLOY NWG STAN LSEG PRU AV LGEN IGG',
  Energy: 'SHEL BP',
  Healthcare: 'AZN GSK HIK GNS',
  'Consumer Defensive': 'ULVR DGE BATS IMB RKT TSCO',
  Materials: 'RIO GLEN AAL ANTO',
  Industrials: 'RR BA REL EXPN BBY WEIR',
  'Consumer Cyclical': 'CPG NXT JD BWY FRAS PETS',
  Utilities: 'NG SSE',
  Communication: 'VOD',
  Technology: 'CCR',
  'Real Estate': 'PHP',
}, '.L')
const FTSE100 = pick(UK, 'HSBA BARC LLOY NWG STAN LSEG PRU AV LGEN SHEL BP AZN GSK HIK ULVR DGE BATS IMB RKT TSCO RIO GLEN AAL ANTO RR BA REL EXPN CPG NXT NG SSE VOD', '.L')
const FTSE250 = pick(UK, 'IGG GNS BBY WEIR JD BWY FRAS PETS CCR PHP', '.L')
const FTSE350 = union(FTSE100, FTSE250)

/* ───────── Japan ───────── */
const JP = build({
  Technology: '6758 8035 6861 6501 6857 6981 6762 7741 6971',
  'Consumer Cyclical': '7203 7267 9983 7201 7269 7270 5108 3382',
  Financials: '8306 8316 8411 8766',
  Industrials: '6367 6954 7011 8058 8031 6326 6301 8002 8015 9020',
  Communication: '9432 9433 9984 7974',
  Healthcare: '4502 4568 4519 4543',
  'Consumer Defensive': '2914 2802',
  Materials: '4063',
  'Real Estate': '8802',
}, '.T')
const NIKKEI225 = pick(JP, '6758 8035 6861 6501 6857 6981 6762 7741 6971 7203 7267 9983 7201 8306 8316 8411 8766 6367 6954 7011 8058 8031 9432 9433 9984 7974 4502 4568 2914 4063 6326 6301 5108', '.T')
const JPX400 = pick(JP, '6758 8035 6861 6501 6857 6981 7741 7203 7267 9983 8306 8316 8766 6367 6954 8058 8031 6326 6301 9432 9433 9984 7974 4502 4568 4519 4543 2914 4063', '.T')
const TOPIX100 = pick(JP, '6758 8035 6861 6501 7203 9983 8306 8316 8411 8766 6367 8058 8031 9432 9433 9984 7974 4502 2914', '.T')

/* ───────── China ───────── */
const CN = build({
  Financials: '601318.SS 600036.SS 601398.SS 601288.SS 601166.SS 600030.SS 300059.SZ',
  'Consumer Defensive': '600519.SS 000858.SZ 600887.SS',
  Energy: '601857.SS 600028.SS',
  Technology: '002415.SZ 300124.SZ',
  Industrials: '300750.SZ 600031.SS 603288.SS',
  Healthcare: '600276.SS 300760.SZ 300015.SZ',
  Materials: '601899.SS 600309.SS',
  Utilities: '600900.SS',
  Communication: '600941.SS',
  'Consumer Cyclical': '000333.SZ 002594.SZ 601888.SS 601012.SS',
})
const SHANGHAI = only(CN, (k) => k.endsWith('.SS'))
const SHENZHEN = only(CN, (k) => k.endsWith('.SZ'))
const CHINEXT = only(CN, (k) => k.startsWith('300'))
const SSE50 = only(CN, (k) => k.endsWith('.SS'))

/* ───────── Germany ───────── */
const DE = build({
  Technology: 'SAP IFX AIXA NEM JEN COK BC8 UTDI',
  Industrials: 'SIE AIR RHM MTX DHL KGX RAA FRA',
  'Consumer Cyclical': 'MBG BMW VOW3 ADS ZAL LHA HOT TKA EVD TUI1',
  Financials: 'ALV MUV2 DBK CBK DB1 HNR1',
  Healthcare: 'FRE FME BAYN MRK SHL QIA EVT AFX SRT3 DRW3',
  Materials: 'BAS HEI SY1 SDF SZG WAF',
  Utilities: 'EOAN RWE NDX1',
  Communication: 'DTE',
  'Consumer Defensive': 'BEI',
  'Real Estate': 'LEG',
}, '.DE')
const DAX = pick(DE, 'SAP IFX SIE AIR RHM MTX DHL MBG BMW VOW3 ADS ZAL ALV MUV2 DBK CBK DB1 HNR1 FRE FME BAYN MRK SHL QIA BAS HEI SY1 EOAN RWE DTE BEI', '.DE')
const MDAX = pick(DE, 'LHA HOT TKA EVD TUI1 LEG KGX RAA FRA SDF NDX1 EVT AFX SRT3', '.DE')
const SDAX = pick(DE, 'SZG WAF DRW3 BC8 COK UTDI JEN', '.DE')
const TECDAX = pick(DE, 'SAP IFX AIXA NEM JEN COK BC8 UTDI EVT AFX SRT3 DRW3 QIA', '.DE')

/* ───────── Singapore ───────── */
const SG = build({
  Financials: 'D05 O39 U11 S68',
  Communication: 'Z74 CC3',
  Industrials: 'C6L S63 BS6 U96 BN4 NS8U S58 C07',
  'Real Estate': 'C38U A17U M44U N2IU C09 U14 H78 J69U ME8U T82U AJBU',
  'Consumer Defensive': 'F34',
  'Consumer Cyclical': 'G13',
  Technology: 'V03',
}, '.SI')
const STI = pick(SG, 'D05 O39 U11 S68 Z74 C6L S63 BS6 U96 C38U A17U M44U N2IU C09 F34 G13', '.SI')
const SG_MID = pick(SG, 'BN4 NS8U S58 U14 H78 J69U ME8U T82U AJBU V03 CC3', '.SI')
const SG_SMALL = pick(SG, 'C07 J69U T82U AJBU CC3', '.SI')

export const UNIVERSES: IndexUniverse[] = [
  make('spx', 'United States', 'S&P 500 (major)', 'Large S&P 500 members (partial list)', SP500),
  make('ixic', 'United States', 'Nasdaq Composite (major)', 'Nasdaq-100 members plus a few other large Nasdaq stocks', NASDAQ_COMP),
  make('ndx', 'United States', 'Nasdaq 100', 'Nasdaq-100 constituents (approximate list)', NDX),
  make('dji', 'United States', 'Dow Jones 30', 'Dow Jones Industrial Average constituents', DOW),
  make('rut', 'United States', 'Russell 2000 (sample)', 'A small sample of Russell 2000 small caps', RUSSELL),
  make('nya', 'United States', 'NYSE Composite (major)', 'Large NYSE-listed stocks', NYSE),

  make('nifty50', 'India', 'NIFTY 50', 'NIFTY 50 constituents, prices in INR', NIFTY50),
  make('niftybank', 'India', 'NIFTY Bank', 'NIFTY Bank constituents, prices in INR', NIFTY_BANK),
  make('niftyit', 'India', 'NIFTY IT', 'NIFTY IT constituents, prices in INR', NIFTY_IT),
  make('niftyfin', 'India', 'NIFTY Financial Services', 'NIFTY Financial Services constituents, prices in INR', NIFTY_FIN),
  make('niftymid', 'India', 'NIFTY Midcap 100 (sample)', 'A sample of NIFTY Midcap 100 stocks, prices in INR', NIFTY_MID),
  make('niftynext', 'India', 'NIFTY Next 50 (major)', 'Major NIFTY Next 50 constituents, prices in INR', NIFTY_NEXT50),
  make('sensex', 'India', 'BSE Sensex', 'BSE Sensex constituents, prices in INR (NSE quotes)', SENSEX),
  make('bse500', 'India', 'BSE 500 (major)', 'NIFTY 50, Next 50 and midcap names as a proxy for the BSE 500, prices in INR', BSE500),

  make('ftse100', 'United Kingdom', 'FTSE 100 (major)', 'Major FTSE 100 constituents, prices in GBp (pence)', FTSE100),
  make('ftse250', 'United Kingdom', 'FTSE 250 (sample)', 'A small sample of FTSE 250 stocks, prices in GBp (pence)', FTSE250),
  make('ftse350', 'United Kingdom', 'FTSE 350 (major)', 'FTSE 100 majors plus the FTSE 250 sample, prices in GBp', FTSE350),
  make('ftseall', 'United Kingdom', 'FTSE All-Share (major)', 'Same major UK names as FTSE 350, prices in GBp', FTSE350),

  make('n225', 'Japan', 'Nikkei 225 (major)', 'Major Nikkei 225 constituents, prices in JPY', NIKKEI225),
  make('topix', 'Japan', 'TOPIX (major)', 'Major Japanese large caps, prices in JPY', JP),
  make('jpx400', 'Japan', 'JPX-Nikkei 400 (major)', 'Major JPX-Nikkei 400 constituents, prices in JPY', JPX400),
  make('topix100', 'Japan', 'TOPIX 100 (major)', 'Largest Japanese companies, prices in JPY', TOPIX100),

  make('sse', 'China', 'Shanghai Composite (major)', 'Major Shanghai-listed A-shares, prices in CNY', SHANGHAI),
  make('csi300', 'China', 'CSI 300 (major)', 'Major Shanghai/Shenzhen A-shares, prices in CNY', CN),
  make('szse', 'China', 'Shenzhen Component (major)', 'Major Shenzhen-listed A-shares, prices in CNY', SHENZHEN),
  make('chinext', 'China', 'ChiNext (major)', 'Major ChiNext stocks, prices in CNY', CHINEXT),
  make('sse50', 'China', 'SSE 50 (major)', 'Major SSE 50 constituents, prices in CNY', SSE50),

  make('dax', 'Germany', 'DAX 40', 'DAX constituents, prices in EUR', DAX),
  make('mdax', 'Germany', 'MDAX (sample)', 'A sample of MDAX stocks, prices in EUR', MDAX),
  make('sdax', 'Germany', 'SDAX (sample)', 'A sample of SDAX stocks, prices in EUR', SDAX),
  make('tecdax', 'Germany', 'TecDAX (major)', 'Major TecDAX stocks, prices in EUR', TECDAX),

  make('sti', 'Singapore', 'Straits Times Index (STI)', 'STI constituents, prices in SGD', STI),
  make('ftsest', 'Singapore', 'FTSE ST All-Share (major)', 'Major Singapore-listed stocks, prices in SGD', SG),
  make('ftsestmid', 'Singapore', 'FTSE ST Mid Cap (sample)', 'A sample of Singapore mid caps, prices in SGD', SG_MID),
  make('ftsestsmall', 'Singapore', 'FTSE ST Small Cap (sample)', 'A sample of Singapore small caps, prices in SGD', SG_SMALL),
]

export const COUNTRIES = [...new Set(UNIVERSES.map((u) => u.country))]

/** symbol -> sector across every universe, for lookups outside the dashboard. */
export const ALL_SECTORS: SectorMap = Object.assign({}, ...UNIVERSES.map((u) => u.sectors))
