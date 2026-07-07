-- Web3 Audience + Web3 wallet owner (single row). domain_view (anon_token), non-Herond.
WITH dv AS (SELECT (SELECT value FROM UNNEST(parameters) WHERE key='domain') AS domain, (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon, DATE(event_timestamp) AS d FROM `herond-browser-prod.analytics.events` WHERE event_name='domain_view' AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)), c AS (SELECT anon, d, (domain IS NOT NULL AND domain != '' AND NOT REGEXP_CONTAINS(LOWER(domain), r'herond')) AS is_external, REGEXP_CONTAINS(LOWER(domain), r'(binance|coinbase|okx|bybit|kucoin|kraken|gate\.io|mexc|bitget|woox|htx|bingx|weex|coinex|bitmart|uniswap|pancakeswap|sushi|curve\.fi|aave|compound|1inch|dydx|gmx|raydium|jup\.ag|jupiter|lido|pendle|jito|hyperliquid|thena|grass\.io|gradient\.network|nodepay|dawn|teneo|aigaea|depin|dephy|blockmesh|openloop|3dos|nexus\.xyz|pipe\.network|fairshares|flow3|opensea|blur\.io|magiceden|rarible|tensor\.trade|metamask|walletconnect|etherscan|bscscan|solscan|dexscreener|dextools|coingecko|coinmarketcap|debank|zapper|zerion|galxe|zealy|layer3|questn|snapshot\.org|airdrop|guild\.xyz|taskon|intract)') AS is_web3 FROM dv),
per_anon AS (
  SELECT anon, LOGICAL_OR(is_external) any_external, LOGICAL_OR(is_web3) any_web3,
    LOGICAL_OR(is_web3 AND d >= DATE_SUB(CURRENT_DATE(),INTERVAL 1 DAY)) w1,
    LOGICAL_OR(is_web3 AND d >= DATE_SUB(CURRENT_DATE(),INTERVAL 7 DAY)) w7,
    LOGICAL_OR(is_web3 AND d >= DATE_SUB(CURRENT_DATE(),INTERVAL 30 DAY)) w30
  FROM c GROUP BY anon),
own AS (SELECT COUNT(DISTINCT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token')) herond_owner
  FROM `herond-browser-prod.analytics.events` WHERE event_name='wallet_status'
    AND (SELECT value FROM UNNEST(parameters) WHERE key='wallet_present')='true'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY))
SELECT COUNTIF(w1) web3_daily, COUNTIF(w7) web3_weekly, COUNTIF(w30) web3_monthly,
  COUNTIF(any_web3) web3_total, COUNTIF(any_external) external_total,
  COUNTIF(any_external AND NOT any_web3) non_web3_total,
  ROUND(COUNTIF(any_web3)*100.0/NULLIF(COUNTIF(any_external),0),1) web3_pct,
  ROUND(COUNTIF(any_web3)*100.0/NULLIF(COUNTIF(any_external AND NOT any_web3),0),1) web3_over_nonweb3_pct,
  (SELECT herond_owner FROM own) herond_owner, 0 extension_owner,
  (SELECT herond_owner FROM own) wallet_owner_total,
  COUNT(DISTINCT anon) domain_anon_total,
  ROUND((SELECT herond_owner FROM own)*100.0/NULLIF(COUNT(DISTINCT anon),0),1) wallet_owner_pct
FROM per_anon
