-- Source: Web3 North Star headline. Two layers, one row:
--   CONFIRMED (nsm_*): distinct anon_token that browsed >=1 tier-1 web3 domain OR used
--     the wallet (wallet_status wallet_present=true / wallet_connect) — deduped union.
--   POTENTIAL (herond_only_30d / tier2_weighted_30d / potential_30d): confirmed ∪ visitors
--     of Herond-owned sites (explicit list, counted 100% by product decision) + a
--     co-visitation estimate for tier-2-only users.
-- Rolling 30d + all-time (180d cap). Page: /north-star.
-- Tier-1 allowlist is GENERATED from reports/web3-audience/web3_domain_whitelist.csv —
-- edit the CSV then run `node scripts/gen-web3-allowlist.mjs`; never hand-edit the list.
WITH dv AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         LOWER((SELECT value FROM UNNEST(parameters) WHERE key='domain')) AS domain,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE event_name='domain_view'
    AND DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
),
we AS (
  SELECT (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') AS anon,
         DATE(event_timestamp) AS d
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= DATE_SUB(CURRENT_DATE(), INTERVAL 180 DAY)
    AND ((event_name='wallet_status'
          AND (SELECT value FROM UNNEST(parameters) WHERE key='wallet_present')='true')
         OR event_name='wallet_connect')
    AND (SELECT value FROM UNNEST(parameters) WHERE key='anon_token') IS NOT NULL
),
t1 AS (
  SELECT anon, d FROM dv
  WHERE domain IN (
-- WEB3_TIER1_START
'36crypto.com','5phutcrypto.io','99faucet.com','a16zcrypto.com','aave.com','acb-crypto.com','aci-token.net','acornbtc.com',
'across.to','acryptominer.io','adac-wallet.de','adbtc.top','adusdc.top','aerodrome.finance','affilionweb3.com','agisolana.com',
'aicryptocore.com','airdrop.io','airdrop4earn.blogspot.com','airdropalert.com','airdropbob.com','airdropbuzz.com','airdropcloud.info','airdropforest.com',
'airdropnetworking.netlify.app','airdrops.io','airdropvillage.io','aixcrypto.ai','akademicrypto.com','alchemy.com','allfaucet.buzz','allweb3.io',
'ambcrypto.com','ankocoin.com','ansemsnft.xyz','aptoslabs.com','arbiscan.io','arbitrationcryptoia.lovable.app','arbitrum.io','arkhamintelligence.com',
'ascendex.com','atftoken.com','autofaucet.org','autolitecoin.xyz','axieinfinity.com','axiom.trade','banfaucet.com','base.org',
'basescan.org','beincrypto.com','beingcrypto.com','best-faucets.com','bestcrypto4u.com','bictoken.global','bifaucet.com','bigcoin.me',
'binance.bh','binance.com','binance.info','binance.th','binance.tr','binaswap-2ca81.firebaseapp.com','binaswap.org','bingx.com',
'birdeye.so','bitcoin-battlefield.pages.dev','bitcoin-casino-ca.click','bitcoin-earn.cc','bitcoin.com','bitcoin.me','bitcoin.org','bitcoinbattlefield.com',
'bitcoinclub.game','bitcoincounterflow.com','bitcoincyclone.com','bitcoininfonews.com','bitcoinity.org','bitcoinmagazine.com','bitcoinmagazinepro.com','bitcoinmining.com',
'bitcoinpriceusd1.net','bitcoinsbest.com','bitcoinskins.net','bitcoinsuisse.com','bitcointalk.org','bitcointricks.com','bitcoinwiki.org','bitcoinwisdom.io',
'bitfaucet.net','bitfinex.com','bitget.com','bitmart.com','blackcoin.org','blockchain-ads.com','blockchain-council.org','blockchain.com',
'blockchaincenter.net','blockchainwork.net','blockchair.com','bloodfaucet.com','bonkcoin.com','boxfaucet.xyz','brecoin.com','bscscan.com',
'btc88.games','btcbulltoken.com','btcfaucet.in','bubblemaps.io','bullwallets.com','bunnyfaucet.com','buxfaucet.com','bybit.com',
'byteblockchain.app','cantonwallet.com','captainaltcoin.com','captchacoin.xyz','cashcattoken.xyz','cccambtc.com','chain.link','chainlist.org',
'changelly.com','changenow.io','checkbitcoinaddress.com','checkcryptoaddress.com','chessfaucet.com','chillfaucet.in','claimcoin.in','claimcrypto.in',
'claimfreecrypto.online','claimfreelitecoin.pp.ua','claimsolana.co.in','clansofsolana.com','clickscoin.com','cloudminecrypto.com','coin-time.space','coin.space',
'coin101coin.com','coin369.vn','coin68.com','coin98.com','coinadster.com','coinalyze.net','coinank.com','coinapp.co',
'coinaugur.ai','coinbar-lisans.icu','coinbase.com','coinbaseman.netlify.app','coinbook.fun','coinbooking.com','coinbrain.com','coinburst.space',
'coinclaim.in','coinclix.co','coincodex.com','coincommunities.org','coincroco.com','coindcx.com','coindepo.com','coindesk.com',
'coindice.win','coindiversity.io','coinearner.net','coinedition.com','coinex.com','coinex.zone','coinexareward.com','coinfalo.com',
'coinfaucet.eu','coinfaucet.io','coinfest.asia','coinfield.exchange','coingabbar.com','coingape.com','coingate.com','coingecko.com',
'coinglass.com','coingraph-update.com','coingrinding.com','coininterestrate.com','coinkeel.com','coinledger.io','coinlineup.com','coinlive.me',
'coinluva.com','coinmarketcal.com','coinmarketcap.com','coinmarketman.com','coinmaster-daily.com','coinmaster.com','coinmastergame.com','coinmill.com',
'coinoswap.com','coinova.pro','coinpayu.com','coinpayu.pro','coinpayz.xyz','coinpedia.org','coinpilotapp.io','coinpin.top',
'coinplay.com','coinpoker.best','coinpoker.com','coinpot.in','coinprediction.ai','coinpulse.cash','coinrepublik.com','coinrex.xyz',
'coinrule.com','coins.game','coinsaff.top','coinsbackcasino.com','coinscap.info','coinserom.com','coinshares.com','coinsimulator.online',
'coinsmakers.com','coinsprobe.com','coinsrise.net','coinstamp.in','coinstats.app','coinstore.com','coinstore.vip','coinstrend.net',
'coinsvalue.net','cointapper.io','cointelegraph.com','cointerminal.com','cointiply.com','cointo.co','cointo.com','cointoplist.net',
'cointoria.com','cointracer.io','cointracerapp.com','cointria.com','coinvestasi.com','coinvs.io','coinw.com','coinwy.com',
'coinzelo.com','coinzi.net','coinzilla.com','coinzup.net','conanbtc.com','coolwallet.io','cow.fi','crosstoken.io',
'cryp2faucet.net','crypto-casinos-canada.com','crypto-casinos.ca','crypto-cloud-mining-cbeff.firebaseapp.com','crypto-mate.org','crypto-pay.today','crypto-radio.eu','crypto-update.live',
'crypto.com','crypto.games','cryptoarena.info','cryptoast.fr','cryptobox.ninja','cryptobreaker.io.kr','cryptobriefing.com','cryptobrowser.site',
'cryptobubbles.net','cryptobull.finance','cryptocal.xyz','cryptochoco.com','cryptoclick.fr','cryptocoinsad.com','cryptocollect.in','cryptocraft.com',
'cryptocurrencycheckout.com','cryptocurrencyjobs.co','cryptodeeptech.ru','cryptodirectories.com','cryptoearns.com','cryptoelite.top','cryptoeyesight.com','cryptofaucet.cc',
'cryptofetchs.com','cryptoflare.net','cryptofunds.watch','cryptofundtrader.com','cryptofuture.co.in','cryptogold.online','cryptojobslist.com','cryptojobss.com',
'cryptojuan.com','cryptojunkie.net','cryptolink.click','cryptolinkforearn.com','cryptominerbros.com','cryptomininggame.com','cryptomus.com','cryptonbtc.com',
'cryptonews.com','cryptonews.net','cryptonomads.org','cryptonomist.ch','cryptonoshi.com','cryptonovapay.com','cryptoofaucet.xyz','cryptopanic.com',
'cryptopayr.com','cryptopennywise.com','cryptopoly.pro','cryptopotato.com','cryptoprivacy.live','cryptopro.ru','cryptoquant.com','cryptoracer.xyz',
'cryptorank.io','cryptorex.net','cryptoroyal.exchange','cryptosparatodos.com','cryptostore.pp.ua','cryptotaxlawyers.io','cryptoterminal.io','cryptothreads.io',
'cryptotimes.io','cryptototem.com','cryptovoe.com','cryptovot.com','cryptowalletsx.com','cryptowasteland.com','cryptowheeloffortune.com','cryptowidgets.net',
'cryptowisser.com','cryptoworlds.space','cryptoworldtools.com','cryptoyieldy.com','cwallet.com','czechwifeswap.com','dapcoin.xyz','debank.com',
'deepcoin.com','deepswap.ai','defiliban.io','defillama.com','defiprime.com','defisaver.com','defiverso.com','designcoin.io',
'deviantsnft.com','dex-screener-16543.firebaseapp.com','dex.do','dexscreener.com','dextools.io','dietbitcoin.tk','dingocoin.com','domiswap.com',
'dragonweb3.online','dune.com','dustswap.wtf','earncrypto.com','earncryptowrs.in','earnfreebitcoinhj.blogspot.com','earnfreecoin.com','earnsolana.xyz',
'easysolana.io','ecotoken.earth','ens.domains','ethereum.org','etherscan.io','ethfaucet.de','euclidswap.io','everswap.com',
'eveynft.xyz','express-wallet.pro','fantom.foundation','farcaster.xyz','fast-bitcoin-tunnel.net','faucet-list.com','faucet.casacam.net','faucet.gold',
'faucet.trade','faucetbest.com','faucetbr.tk','faucetbravo.fun','faucetcrypto.com','faucetdashboard.com','faucetearner.org','faucetfortune.com',
'faucetguard.live','faucetinvestigation.netlify.app','faucetlab.win','faucetlist.top','faucetly.pw','faucetmatrix.io','faucetpay.com.in','faucetpay.gift',
'faucetpay.io','faucetpayme.com','faucetpaymy.com','faucetpayz.com','faucetpepe.xyz','faucetpump-91924.firebaseapp.com','faucetpump.com','faucets.to',
'faucetsamyy.xyz','faucetspy.com','faucetworld.in','faucetz.top','firefaucet.win','firepay-wallet.com','fkwallet.io','flappycoin.app',
'flyfaucet.online','forumcoin.win','four.meme','fractionmining.com','free-ethereum.io','free-litecoin.com','freeairdrops.io','freebinancecoin.com',
'freebitco.in','freebitcoin.io','freebnbcoin.com','freecryptoss.com','freeethereum.com','freesolana.top','freetokenfaucet.com','freetoncoin.in',
'funfaucet.in','gala.com','galxe.com','gamefaucet.fun','garfieldtoken.com','geckoterminal.com','gemini.com','gmgn.ai',
'gmwallet.app','gmx.io','gomining.com','goodwallet.xyz','gopay-wallet.com','gopluslabs.io','gramwallet.io','grogrowthcoin.com',
'gwallet.dev','hatecoin.me','hdmovieswap.com','helpfpcoin.site','herond-luckydraw.vercel.app','hey.xyz','hotcoin.com','hotcrypto.info',
'houdiniswap.com','htx.com','hyperliquid.xyz','imgwallet.com','immutable.com','injective.com','inkyswap.com','jettcrypto.in',
'johnnybitcoin.com','jup.ag','kaito.ai','kanalcoin.com','keplr.app','kindswap.world','kitsucoin.xyz','koinswap.io',
'kppmining.com','kraken.com','kriptocoin.my.id','kryptofaucet.com','kucoin.com','kyberswap.com','landcoin.live','layer3.xyz',
'layerswap.io','lbank.com','learnweb3.io','leboncoin.fr','ledger.com','limercoin.com','linea.build','litecoin-mining.cc',
'litecoin.org','litefaucets.com','liteswap.app','litvmswap.com','localcoinswap.com','lookonchain.com','lootersnft.xyz','luna-wallet.com',
'm-faucet.com','magiceden.io','maswap.biz','matcha.xyz','megano-coin.xyz','meldcrypto.com','mempool.space','messari.io',
'metamask.github.io','metamask.io','meteora.ag','mexaswap.xyz','mexc.co','mexc.com','mgcoin.web.id','mindcraftnft.xyz',
'minebittoken.net','mineswap.gg','minicoin.xyz','mining-dutch.nl','mining-trx.com','mining-usdt.com','miningcombo.com','miningperia.com',
'miningpoolstats.stream','monacoin.xyz','monad.xyz','monkeyonusdc.xyz','monsterfaucet.com','movvewallet.com','mstblockchain.com','mttswap.xyz',
'muridweb3.blogspot.com','mwxtoken.ai','mybtc.world','mydaughterswap.com','mydogfaucet.com','mytonwallet.org','mywallet.io','nansen.ai',
'naticrypto.com','ncwallet.net','neocoin.top','nextfaucet.com','nft.io','nftbattleminers.com','nftenex.com','nftevening.com',
'nftnewstoday.com','nfts2.me','nfts2me.com','nftt.market','novanft.xyz','novawallet.io','numizmat-coin.ru','nusacoin.org',
'offers4crypto.xyz','oklink.com','okx.com','oncoin.com','onekey.so','oneswap.cc','onlyfaucet.com','opensea.io',
'orangedatamining.com','pactswap.io','paintswap.io','pairdrop.net','pancakeswap.finance','pandafaucet.com','parisblockchainweek.com','parkingdebatablefaucet.com',
'pawfaucet.pw','pennycryptocurrency.com','pepeminercoin.lovable.app','perawallet.app','perfectairdrope.blogspot.com','phantom.app','phantom.com','phemex.com',
'phoenixtoken.net','pi-blockchain.net','playcryptodice.online','playerbtc.com','playmining.com','polygon.technology','polygonscan.com','pricepertoken.com',
'ptc4btc.com','pump.fun','pumpkinswap.app','pupuweb3.com','qkittyswap.fi','questn.com','quicknode.com','quickswap.exchange',
'rabby.io','radarcrypto.life','rainbow.me','raydium.io','relay.link','reown.com','revoke.cash','rewardywallet.com',
'rhinobitcoin.com','richecoin.org','rollercoin.com','rosecrypto.space','rubiconstaking.com','rugcheck.xyz','s7-expresswallet.pro','safepal.com',
'safeswap.es','sakuraswap.com','satoshifaucet.io','satuwallet.com','scroll.io','securyswap.com','sei.io','sgtap2coin.com',
'shilling-e-wallet.github.io','shortlinksfaucet.xyz','simpleswap.io','simplystaking.com','singularitynft.com','sirrin-crypto.com','slimecoin.io','slurpyswap.com',
'smart-wallet-web.com','smartusdtpro.com','snapshot.org','solana-creator.com','solana-miner.com','solana.com','solana.fm','solanacompass.com',
'solanafloor.com','solanafunded.com','solanai.tech','solanaleveling.com','solanamobile.com','solanasensei.com','solfaucet.com','solflare.com',
'solscan.io','spaceswap.tech','spacetoken.tech','spacewaytoken.com','spetrocoin.com','ssrmining.com','stackwallet.com','standwithcrypto.org',
'stargate.finance','stepn.com','subwallet.app','sui.io','suiscan.xyz','summertoken.io','sunfaucet.com','swap.ai',
'swap.family','swapbox.top','swapdf.com','swaphood.finance','swapixs.com','swapmommies.com','swappa.com','swapped.com',
'swapper.finance','swapperai.com','swapplicants.com','swappz.com','swaproyale.com','swapsluts.com','swapsmut.com','swaptron.cc',
'swapzone.io','takeucoin.com','tangem.com','tap-coin.de','tap4coin.com','tarafaucet.online','tartswap.com','taskon.xyz',
'tcc-coin.com','tensor.trade','tfaucet.com','thearwallet.com','theblock.co','thecrypto.app','theinventorynft.xyz','therobinhoodnft.xyz',
'thetatoken.org','thirdweb.com','tikcoin.info','timesofblockchain.com','token-ticker.xyz','token.io','token2049.com','tokengo.com',
'tokenomist.ai','tokenpocket.pro','tokenrobinson.xyz','tokenrouter.com','tokenrun.app','tokens.fun','tokensniffer.com','tokenstorm.com',
'tokentable.xyz','tokentactics.xyz','tokentopnews.com','tokentrove.com','tokenxsender.com','tokocrypto.com','tolenocoin.com','ton.org',
'tonscan.org','tonviewer.com','toobit.com','tpwallet.io','tradingfeebinance.vercel.app','tradingview.com','trbinance.com','trendbtc.app',
'trezor.io','tronscan.org','trumpfaucet.com','trustwallet.com','ttcoin.info','typhonwallet.io','ucoin.net','uniswap.org',
'upbit.com','usdcurve.fun','usdtb.money','usdtbold.com','usdtearn.win','usdtfaucet56.blogspot.com','usdtgrowx.com','usdtkong.com',
'usdtlux.io','usdtportal.com','velltoken.com','velodrome.finance','viefaucet.com','vipfaucet.de','vipfaucet.io','wallchain.xyz',
'wallet.google','wallet.pt','wallet.tg','walletconnect.com','walletconnect.network','walletconnect.org','walletguard.app','walletsweep.com',
'web3-umber-xi.vercel.app','web3-wallet-dashboard.firebaseapp.com','web3.career','web3academy.pro','web3auth.io','web3dc.xyz','web3eco.io','web3forms.com',
'web3paymentsolutions.io','web3universe.de','weex.com','whitegoldtoken.com','wibucrypto.pro','willyswallets.com','wynnwallet.net','xcloudmining.com',
'xt.com','xyzcrypto.io','yieldsolana.com','yoroiwallet.com','zealy.io','zenotoken.com','zercoin.click','zerocoin.online',
'zevbtc.cn','zksync.io','zoomfaucet.com','zora.co','zygoswap.io'
-- WEB3_TIER1_END
  )
),
per_anon AS (
  SELECT anon,
    LOGICAL_OR(src='b' AND d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)) AS b30,
    LOGICAL_OR(src='w' AND d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)) AS w30,
    LOGICAL_OR(TRUE) AS ever
  FROM (
    SELECT anon, d, 'b' AS src FROM t1
    UNION ALL
    SELECT anon, d, 'w' AS src FROM we
  )
  WHERE anon IS NOT NULL AND anon != ''
  GROUP BY anon
),
mau AS (
  SELECT
    COUNT(DISTINCT IF(d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY), anon, NULL)) AS mau_30d,
    COUNT(DISTINCT anon) AS mau_total
  FROM dv WHERE anon IS NOT NULL AND anon != '' AND domain IS NOT NULL AND domain != ''
),
-- Potential = users that touch web3, upper layer of the North Star:
--   confirmed (tier-1 ∪ wallet)  ∪  herond.org visitors (our own web3 surface, counted 100%)
--   +  a statistical estimate for people only seen on mixed tier-2 sites (co-visitation %).
-- Tier-2 % are measured co-visitation rates from WEB3_AUDIENCE_ANALYSIS.md /
-- reports/web3-audience/tier2_covisit.csv (herond.org removed — it is deterministic here).
-- Refresh the list monthly together with that CSV.
measured30 AS (SELECT anon FROM per_anon WHERE b30 OR w30),
-- Herond-owned properties, EXPLICIT list (audit 2026-07-22: an unanchored REGEXP 'herond'
-- also matched ephemeral deploy-previews and would match any future look-alike domain).
-- domain_view normalizes to the root domain, so points.herond.org lands in herond.org.
her30 AS (
  SELECT DISTINCT anon FROM dv
  WHERE domain IN ('herond.org','herondlabs.com','herond-luckydraw.vercel.app')
    AND anon IS NOT NULL AND anon != ''
    AND d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
),
det30 AS (SELECT DISTINCT anon FROM (SELECT anon FROM measured30 UNION ALL SELECT anon FROM her30)),
t2pct AS (SELECT * FROM UNNEST([STRUCT<domain STRING, pct FLOAT64>
  ('google.com',2.5),('youtube.com',7.6),('t.co',6.4),('x.com',12.9),('t.me',10.8),
  ('facebook.com',9.6),('tiktok.com',9.5),('instagram.com',11.7),('twitter.com',4.9),
  ('reddit.com',10.2),('duckduckgo.com',3.4),('discord.com',34.1),('chatgpt.com',23.0),
  ('wikipedia.org',7.9),('github.com',21.6),('telegram.org',25.1),('bing.com',5.4),
  ('yahoo.com',7.8),('claude.ai',29.3),('quora.com',9.8),('vnexpress.net',19.7),
  ('medium.com',37.2),('substack.com',37.8),('cafef.vn',25.0),('investing.com',73.1),
  ('stackoverflow.com',45.0),('reuters.com',7.1),('forbes.com',42.9),('bloomberg.com',33.3),
  ('cnbc.com',50.0),('vietstock.vn',28.6),('stackexchange.com',28.6),('tradingeconomics.com',50.0)])),
t2only AS (
  -- NOT EXISTS (not NOT IN): a single NULL in det30 would silently zero out NOT IN.
  SELECT v.anon, MAX(p.pct)/100 AS mp
  FROM dv v JOIN t2pct p ON v.domain = p.domain
  WHERE v.d >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)
    AND v.anon IS NOT NULL AND v.anon != ''
    AND NOT EXISTS (SELECT 1 FROM det30 d3 WHERE d3.anon = v.anon)
  GROUP BY v.anon
),
pot AS (
  SELECT
    (SELECT COUNT(*) FROM det30) - (SELECT COUNT(*) FROM measured30) AS herond_only_30d,
    IFNULL((SELECT CAST(ROUND(SUM(mp)) AS INT64) FROM t2only), 0)    AS tier2_weighted_30d,
    (SELECT COUNT(*) FROM det30)
      + IFNULL((SELECT CAST(ROUND(SUM(mp)) AS INT64) FROM t2only), 0) AS potential_30d
)
SELECT
  COUNTIF(b30 OR w30)            AS nsm_30d,
  COUNTIF(b30)                   AS browsing_30d,
  COUNTIF(w30)                   AS wallet_30d,
  COUNTIF(b30 AND w30)           AS both_30d,
  COUNTIF(b30 AND NOT w30)       AS browsing_only_30d,
  COUNTIF(w30 AND NOT b30)       AS wallet_only_30d,
  (SELECT mau_30d FROM mau)      AS mau_30d,
  ROUND(COUNTIF(b30 OR w30) * 100.0 / NULLIF((SELECT mau_30d FROM mau), 0), 1) AS nsm_pct,
  COUNTIF(ever)                  AS nsm_total,
  (SELECT mau_total FROM mau)    AS mau_total,
  (SELECT herond_only_30d FROM pot)   AS herond_only_30d,
  (SELECT tier2_weighted_30d FROM pot) AS tier2_weighted_30d,
  (SELECT potential_30d FROM pot)      AS potential_30d
FROM per_anon
