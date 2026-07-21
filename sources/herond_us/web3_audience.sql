-- Source: Web3 Audience from domain_view (last 14d), EXCLUDING Herond's own domains.
-- Denominator = distinct anon_token that browsed >=1 external (non-Herond) domain.
-- Numerator = those that visited >=1 web3-classified domain. Event live from ~2026-06-30.
WITH dv AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='domain') AS domain,
         (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         event_timestamp
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name='domain_view' AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 14 DAY)
),
c AS (
  SELECT anon,
    CASE
      WHEN REGEXP_CONTAINS(domain, r'(binance|coinbase|okx|bybit|kucoin|kraken|gate\.io|mexc|bitget|woox|htx|bingx|weex|coinex|bitmart)') THEN 'CEX'
      WHEN REGEXP_CONTAINS(domain, r'(uniswap|pancakeswap|sushi|curve\.fi|aave|compound|1inch|dydx|gmx|raydium|jup\.ag|jupiter|lido|pendle|jito|hyperliquid|thena)') THEN 'DeFi/DEX'
      WHEN REGEXP_CONTAINS(domain, r'(grass\.io|gradient\.network|nodepay|dawn|teneo|aigaea|depin|dephy|blockmesh|openloop|3dos|nexus\.xyz|pipe\.network|fairshares|flow3)') THEN 'DePIN/farm'
      WHEN REGEXP_CONTAINS(domain, r'(opensea|blur\.io|magiceden|rarible|tensor\.trade)') THEN 'NFT'
      WHEN REGEXP_CONTAINS(domain, r'(metamask|walletconnect|etherscan|bscscan|solscan|dexscreener|dextools|coingecko|coinmarketcap|debank|zapper|zerion)') THEN 'Wallet/infra'
      WHEN REGEXP_CONTAINS(domain, r'(galxe|zealy|layer3|questn|snapshot\.org|airdrop|guild\.xyz|taskon|intract)') THEN 'Quest/airdrop'
      ELSE NULL END AS web3cat
  FROM dv WHERE domain IS NOT NULL AND domain != '' AND NOT REGEXP_CONTAINS(LOWER(domain), r'herond')
)
SELECT COUNT(DISTINCT anon) AS total_anon,
       COUNT(DISTINCT IF(web3cat IS NOT NULL, anon, NULL)) AS web3_anon,
       ROUND(COUNT(DISTINCT IF(web3cat IS NOT NULL, anon, NULL)) * 100.0 / NULLIF(COUNT(DISTINCT anon),0), 1) AS web3_pct
FROM c
