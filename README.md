# Reindustrialize America — World Industry

A free, browser-based industrial strategy simulation. Play the United States, China or the EU-27 through a decade of industrial competition. Balance industrial investment, energy, trade, supply-chain resilience, and the consequences of lost manufacturing capacity.

## Play

[Play the public game](https://davidschweickart.github.io/reindustrialize-america/) or run the local static site:

```sh
python -m http.server 8000 --directory docs
```

Visit http://localhost:8000. No server-side code, login, external API keys, or dependencies are required. Each campaign's progress is stored locally in the player's browser.

## Release 10: Food supply and infrastructure access

[Play the historical case](https://davidschweickart.github.io/reindustrialize-america/danfoss-case.html). It separates the documented 2021 transaction and consent judgment from three interactive counterfactual policy scenarios: blocking the acquisition, allowing it without a remedy, and a divestiture with hypothetical implementation. The two-component supply chain models orbital motors and hydraulic steering units, qualification, inventory, repair priority and sector-level downtime. It uses only public primary-source history. Game results are not estimates of actual company conduct, downstream losses or damages.

Release 8 adds OEM deferred deliveries and contribution, dealer repair backlog, farmers’ seasonal fieldwork, contractor crew-days and service jobs, plus interactive cost pass-through and finite rental sponsorship. USDA and FHWA references explain the operational mechanisms; every outcome is explicitly illustrative. Existing saves remain compatible.

Release 9 adds persistent, sampled planting and infrastructure tasks: deadlines, recovery days, usable schedule buffers, and actual modeled milestone slippage rather than treating all exposure as irreversible. The same finite rental pool applies. Results are hypothetical, not measured historical outcomes.

Release 10 connects uniquely settled planting and construction tasks to later fictional food-unit and infrastructure-access shortfalls, with finite reserves and temporary routes to offset them without changing the underlying task outcome. No actual national or company losses are estimated.

## World Industry features

- Three AI-competing national economies and 40-quarter campaigns.
- Riverbend, the original 12-quarter factory campaign.
- Farm-equipment OEMs with finite hydraulic motor inventory, supplier qualification, domestic tooling, replacement-part allocation, and emergency freight.
- Cascading machinery downtime, crop-output and food-price indices, reserves and imported food.
- Fictional merger review that changes common ownership, purchasing costs and correlated risk.
- A simultaneous, capacity-constrained global merchant motor exchange. Priority bids win a larger share of supply at a higher cost, potentially displacing rival OEMs.

The game distinguishes real historical manufacturing benchmarks from explicitly hypothetical company, price, geography, capacity and policy parameters. The scenario is an educational model, not an economic or investment forecast. See **Data & assumptions** inside the game for source links and limitations.

## Verification

Run the seven Node.js tests; no package installation is necessary.

```sh
node tests/competition.js
node tests/economy.js
node tests/farm.js
node tests/food.js
node tests/corporate.js
node tests/motor-market.js
node tests/danfoss-case.js
```

The current release was tested on desktop and a phone-sized browser viewport. The public build contains no personal game saves, account details, deployment credentials or proprietary business information.

## Roadmap

Add more linked industries, trace domestic and imported content through multiple supplier tiers, and model regional industrial capabilities with comparable public data.

This repository provides the playable game and its source for review. No additional open-source license has been selected.
