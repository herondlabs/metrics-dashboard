#!/usr/bin/env python3
"""Classify domain_view domains into web3 tiers.

Tier 1: clearly web3 (DEX, CEX, wallets, explorers, NFT, quest platforms...)
Tier 2: mixed content with web3 share (social, news, dev platforms...)
Tier 0: no meaningful web3 relevance
"""
import csv
import re

SRC = "domain_view_all_domains.csv"
OUT = "web3_domain_whitelist.csv"

# --- Tier 1: curated exact-match list (known web3 domains) ---
TIER1_EXACT = {
    # CEX
    "binance.com", "okx.com", "bybit.com", "kucoin.com", "gate.io", "mexc.com",
    "mexc.co", "bitget.com", "kraken.com", "coinbase.com", "crypto.com", "htx.com",
    "bingx.com", "bitmart.com", "lbank.com", "weex.com", "toobit.com", "bitfinex.com",
    "upbit.com", "bithumb.com", "coinex.com", "phemex.com", "deepcoin.com", "xt.com",
    "poloniex.com", "gemini.com", "bitstamp.net", "probit.com", "ascendex.com",
    # Price tracking / data
    "coinmarketcap.com", "coingecko.com", "dexscreener.com", "dextools.io",
    "defillama.com", "geckoterminal.com", "cryptorank.io", "coinpaprika.com",
    "tradingview.com", "messari.io", "tokenterminal.com", "birdeye.so",
    "coincarp.com", "coincodex.com", "livecoinwatch.com", "cryptobubbles.net",
    # DEX / DeFi
    "uniswap.org", "app.uniswap.org", "pancakeswap.finance", "raydium.io",
    "jup.ag", "jupiter.exchange", "1inch.io", "sushi.com", "curve.fi", "aave.com",
    "compound.finance", "lido.fi", "rocketpool.net", "gmx.io", "dydx.exchange",
    "hyperliquid.xyz", "app.hyperliquid.xyz", "orca.so", "meteora.ag",
    "pump.fun", "moonshot.money", "four.meme", "sunpump.meme", "odos.xyz",
    "matcha.xyz", "cow.fi", "balancer.fi", "quickswap.exchange", "trader.xyz",
    "aerodrome.finance", "velodrome.finance", "spookyswap.finance", "osmosis.zone",
    "thorswap.finance", "stargate.finance", "synapseprotocol.com", "across.to",
    "bungee.exchange", "jumper.exchange", "relay.link", "changenow.io",
    "simpleswap.io", "stealthex.io", "changelly.com", "sideshift.ai", "exch.net",
    # Wallets
    "metamask.io", "phantom.com", "phantom.app", "trustwallet.com", "rabby.io",
    "rainbow.me", "argent.xyz", "safepal.com", "tokenpocket.pro", "okxwallet.com",
    "keplr.app", "solflare.com", "exodus.com", "atomicwallet.io", "ledger.com",
    "trezor.io", "tangem.com", "onekey.so", "bitkeep.com", "mathwallet.org",
    # Explorers
    "etherscan.io", "bscscan.com", "solscan.io", "polygonscan.com", "arbiscan.io",
    "basescan.org", "optimistic.etherscan.io", "snowtrace.io", "tronscan.org",
    "blockchain.com", "blockchair.com", "mempool.space", "solana.fm",
    "suivision.xyz", "suiscan.xyz", "tonscan.org", "tonviewer.com", "explorer.sui.io",
    "oklink.com", "debank.com", "zapper.xyz", "arkham.com", "arkhamintelligence.com",
    "bubblemaps.io", "nansen.ai", "dune.com", "lookonchain.com",
    # NFT
    "opensea.io", "blur.io", "magiceden.io", "rarible.com", "zora.co",
    "tensor.trade", "okx.com/nft", "element.market", "looksrare.org",
    # Quest / airdrop / points
    "galxe.com", "zealy.io", "layer3.xyz", "questn.com", "taskon.xyz",
    "intract.io", "soquest.xyz", "airdrops.io", "airdropalert.com", "earnifi.com",
    "kaito.ai", "yaps.kaito.ai", "wallchain.xyz", "cookie.fun",
    # Chains / L2 / infra
    "ethereum.org", "solana.com", "polygon.technology", "arbitrum.io",
    "optimism.io", "base.org", "zksync.io", "starknet.io", "scroll.io",
    "linea.build", "blast.io", "sui.io", "aptoslabs.com", "ton.org",
    "near.org", "avax.network", "fantom.foundation", "celestia.org",
    "monad.xyz", "berachain.com", "sonic.game", "injective.com", "sei.io",
    "cosmos.network", "polkadot.network", "chain.link", "chainlist.org",
    # Dev / infra
    "alchemy.com", "infura.io", "moralis.io", "thirdweb.com", "quicknode.com",
    "helius.dev", "remix.ethereum.org", "hardhat.org", "soliditylang.org",
    "wagmi.sh", "viem.sh", "walletconnect.com", "reown.com",
    # Social-fi / identity
    "farcaster.xyz", "warpcast.com", "lens.xyz", "hey.xyz", "ens.domains",
    "snapshot.org", "mirror.xyz", "paragraph.xyz", "debank.com",
    # News (crypto-native = tier 1)
    "coindesk.com", "cointelegraph.com", "theblock.co", "decrypt.co",
    "beincrypto.com", "cryptoslate.com", "u.today", "ambcrypto.com",
    "cryptonews.com", "bitcoinmagazine.com", "blockworks.co", "dlnews.com",
    "coinbureau.com", "cryptopotato.com", "newsbtc.com", "bitcoinist.com",
    "coin68.com", "tapchibitcoin.io", "coincuadan.com", "marginatm.com",
    "kenh14crypto.com", "gfsblockchain.com", "hakresearch.com", "holdstation.com",
    # Utilities
    "revoke.cash", "gopluslabs.io", "honeypot.is", "tokensniffer.com",
    "rugcheck.xyz", "gmgn.ai", "photon-sol.tinyastro.io", "bullx.io",
    "axiom.trade", "nova.trade", "faucetcrypto.com", "cloudminecrypto.com",
    "freebitco.in", "cointiply.com", "firefaucet.win",
    # Gaming / metaverse web3
    "axieinfinity.com", "stepn.com", "gala.com", "immutable.com",
    "ronin.network", "skymavis.com", "hamsterkombat.io", "notcoin.io",
    "catizen.ai", "seeddao.org", "tonstarter.com",
    # Herond web3 properties (own product — counted tier-1 by product decision, 2026-07-22)
    "herond-luckydraw.vercel.app", "herond.org",
}

# Verified non-crypto false positives — opened & checked 2026-07-22. Each hit a web3
# keyword (mostly "swap"/"coin"/"wallet") but is NOT web3: AI face-swap, used-electronics
# marketplace, movie piracy, French classifieds, currency converter, Google Wallet, IPTV
# card-sharing, a mobile game, a parked domain, and several "swap" adult sites.
TIER1_FP_EXACT = {
    "deepswap.ai", "swappa.com", "swap.ai", "hdmovieswap.com", "leboncoin.fr",
    "coinmill.com", "wallet.google", "cccambtc.com", "gopay-wallet.com",
    "faucet.casacam.net", "coinmastergame.com",
    "swap.family", "swapplicants.com", "swappz.com", "czechwifeswap.com",
    "mydaughterswap.com", "swapmommies.com", "swapsluts.com", "swapsmut.com",
}

# Strong web3 keyword patterns for the long tail (conservative, word-ish boundaries)
TIER1_PATTERNS = [
    r"crypto", r"blockchain", r"\bdefi\b|defi(swap|llama|chain)|(^|[.-])defi",
    r"bitcoin", r"btc(?![a-z])", r"ethereum", r"(^|[.-])eth(er)?(scan|swap)",
    r"(^|[.-])nft", r"nft($|[.-])", r"airdrop", r"staking", r"(^|[.-])swap|swap($|[.-])",
    r"(^|[.-])dex($|[.-])|dexscreener|dextools", r"(^|[.-])token|token($|[.-])",
    r"(^|[.-])coin|coin($|[.-])", r"web3", r"metamask", r"binance", r"solana",
    r"(^|[.-])dao($|[.-])", r"memecoin", r"altcoin", r"stablecoin", r"usdt|usdc",
    r"(^|[.-])mining|mining($|[.-])", r"faucet", r"wallet",
]
TIER1_RE = re.compile("|".join(TIER1_PATTERNS))

# False-positive guards for keyword matches
FP_GUARDS = re.compile(
    r"(coincidence|raincoat|walletpurse|swapmeet|miningequipment|"
    r"coinlaundry|laundry|coinstar|tokenring|"
    r"define|definit|faceswap|swapface|face-swap|swapfone|deepswap|"
    r"jav|porn|sex|xxx|hentai|sluts|smut|wifeswap|daughterswap|swapmom|swapplicant|swappz|"
    r"movieswap|hdmovie|leboncoin|coinmill|coinmaster|cccam|cardshar|iptv|"
    r"tokeny(?!ield)|swapmoto)"
)

# --- Tier 2: mixed-content platforms where a web3 share exists ---
# web3_pct filled later from empirical co-visitation
TIER2 = {
    "x.com", "twitter.com", "t.co",             # crypto twitter
    "t.me", "telegram.org", "web.telegram.org",  # crypto TG communities
    "discord.com", "discord.gg",
    "reddit.com",
    "youtube.com",
    "medium.com",
    "github.com",
    "tradingeconomics.com", "investing.com",
    "binance.us",
    "quora.com",
    "substack.com",
    "tiktok.com",
    "facebook.com",
    "instagram.com",
    "google.com",                                # search gateway
    "bing.com", "duckduckgo.com",
    "chatgpt.com", "chat.openai.com", "claude.ai", "gemini.google.com",
    "wikipedia.org",
    "bloomberg.com", "reuters.com", "cnbc.com", "forbes.com",
    "yahoo.com", "finance.yahoo.com",
    "cafef.vn", "vnexpress.net", "vietstock.vn", "24hmoney.vn",
    "stackoverflow.com", "stackexchange.com",
}

def classify(domain: str) -> str:
    d = domain.lower().strip()
    if d in TIER1_FP_EXACT:
        return "0"           # verified non-crypto, overrides any keyword hit
    if d in TIER1_EXACT:
        return "1"
    if d in TIER2:
        return "2"
    if TIER1_RE.search(d) and not FP_GUARDS.search(d):
        return "1-keyword"   # keyword-matched, needs spot check
    return "0"

rows = list(csv.DictReader(open(SRC)))
out_rows = []
stats = {"1": [0, 0, 0], "1-keyword": [0, 0, 0], "2": [0, 0, 0], "0": [0, 0, 0]}
for r in rows:
    tier = classify(r["domain"])
    u, v = int(r["unique_users"]), int(r["views"])
    stats[tier][0] += 1
    stats[tier][1] += u
    stats[tier][2] += v
    out_rows.append({**r, "tier": tier})

with open(OUT, "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["domain", "unique_users", "views", "tier"])
    w.writeheader()
    w.writerows(out_rows)

print(f"{'tier':<10} {'domains':>8} {'user-pairs':>10} {'views':>9}")
for t, (d, u, v) in stats.items():
    print(f"{t:<10} {d:>8} {u:>10} {v:>9}")

# Show top keyword-matched for manual verification
print("\nTop tier 1-keyword matches (verify):")
kw = [r for r in out_rows if r["tier"] == "1-keyword"]
kw.sort(key=lambda r: -int(r["unique_users"]))
for r in kw[:40]:
    print(f"  {r['domain']:<45} users={r['unique_users']:>5} views={r['views']}")
