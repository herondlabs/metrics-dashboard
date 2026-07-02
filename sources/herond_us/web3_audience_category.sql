-- Source: Web3 Audience composition by category (domain_view 14d, non-Herond).
WITH dv AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='domain') AS domain,
         (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon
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
SELECT web3cat AS category, COUNT(DISTINCT anon) AS anons, COUNT(*) AS visits
FROM c WHERE web3cat IS NOT NULL GROUP BY web3cat ORDER BY anons DESC
