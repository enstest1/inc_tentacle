import { formatUnits, zeroAddress, type Address } from "viem";
import { makePublicClient } from "./client";
import { tentacleAbi } from "./contracts";
import { loadDeployments } from "./deployments";
import { aggregateBatchEvents, configuredTokenTotals, type BatchEventLike } from "./stats";

const WINDOW = 8000n;
const CHUNK = 1000n;
const TTL = 60_000;
type Activity = BatchEventLike & { transactionHash: string; blockNumber: bigint; logIndex: number };

async function readRecent(chainId: number) {
  const deployments = loadDeployments(chainId).deployments;
  const client = makePublicClient(chainId);
  const latest = await client.getBlockNumber();
  const fromBlock = latest >= WINDOW ? latest - WINDOW + 1n : 0n;
  const allEvents: Activity[] = [];
  const seen = new Set<string>();
  const deploymentStats = [];
  for (const deployment of deployments) {
    if (deployment.tentacle.toLowerCase() === zeroAddress) {
      deploymentStats.push({ label: deployment.label, deployed: false });
      continue;
    }
    const events: Activity[] = [];
    for (let from = fromBlock; from <= latest; from += CHUNK) {
      const to = from + CHUNK - 1n > latest ? latest : from + CHUNK - 1n;
      const logs = await client.getContractEvents({
        address: deployment.tentacle as Address, abi: tentacleAbi,
        eventName: "BatchExecuted", fromBlock: from, toBlock: to,
      });
      for (const log of logs) {
        const a = log.args;
        if (!a.sender || !a.asset || a.totalAssetAmount === undefined || a.recipientCount === undefined || !log.transactionHash || log.blockNumber === null || log.logIndex === null) continue;
        const key = log.transactionHash + ":" + log.logIndex;
        const event = { sender: a.sender, asset: a.asset, totalAssetAmount: a.totalAssetAmount, totalNativeTopUp: a.totalNativeTopUp ?? 0n, recipientCount: a.recipientCount, transactionHash: log.transactionHash, blockNumber: log.blockNumber, logIndex: log.logIndex };
        events.push(event);
        if (!seen.has(key)) { seen.add(key); allEvents.push(event); }
      }
    }
    const stats = aggregateBatchEvents(events);
    deploymentStats.push({ label: deployment.label, deployed: true, contract: deployment.tentacle, batches: stats.batches, recipients: stats.recipients, uniqueSenders: stats.uniqueSenders, ethDistributed: formatUnits(stats.ethDistributedWei, 18) });
  }
  const stats = aggregateBatchEvents(allEvents);
  const tokens = configuredTokenTotals(deployments, stats.tokenTotals).map(t => ({ symbol: t.symbol, address: t.address, distributed: formatUnits(t.total, t.decimals) }));
  const recent = allEvents.sort((a,b) => a.blockNumber === b.blockNumber ? b.logIndex - a.logIndex : a.blockNumber > b.blockNumber ? -1 : 1).slice(0, 30).map(e => {
    const token = deployments.find(d => d.token.toLowerCase() === e.asset.toLowerCase());
    return { transactionHash: e.transactionHash, logIndex: e.logIndex, blockNumber: e.blockNumber.toString(), sender: e.sender, recipients: Number(e.recipientCount), asset: e.asset.toLowerCase() === zeroAddress ? "ETH" : token?.tokenSymbol ?? e.asset, amount: formatUnits(e.totalAssetAmount, e.asset.toLowerCase() === zeroAddress ? 18 : token?.tokenDecimals ?? 18) };
  });
  return { chainId, batches: stats.batches, recipients: stats.recipients, uniqueSenders: stats.uniqueSenders, ethDistributed: formatUnits(stats.ethDistributedWei,18), tokens, deployments: deploymentStats, recent, scope: { fromBlock: fromBlock.toString(), toBlock: latest.toString(), updatedAt: new Date().toISOString(), lifetime: false }, note: chainId === 763373 ? "Recent testnet events only; not users or traction." : "Recent mainnet events only, including any project testing. Sender addresses and recipients are not unique people." };
}
type Snapshot = Awaited<ReturnType<typeof readRecent>>;
const cache = new Map<number, { expires: number; value: Promise<Snapshot> }>();
export function getAgentStats(chainId: number): Promise<Snapshot> {
  if (![57073,763373].includes(chainId)) return Promise.reject(new Error("Unsupported network"));
  const cached = cache.get(chainId);
  if (cached && cached.expires > Date.now()) return cached.value;
  const value = readRecent(chainId).catch(error => { cache.delete(chainId); throw error; });
  cache.set(chainId, { expires: Date.now() + TTL, value });
  return value;
}
