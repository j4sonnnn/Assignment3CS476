import "dotenv/config";
import { artifacts } from "hardhat";
import {
  createWalletClient,
  createPublicClient,
  http,
  parseUnits,
  getAddress,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const RPC_URL = process.env.RPC_URL!;
const CHAIN_ID = Number(process.env.CHAIN_ID!);
const PRIVATE_KEY = (process.env.PRIVATE_KEY || "").replace(/^0x/, "");
const TOKEN = process.env.TOKEN_ADDRESS as `0x${string}`;

async function main() {
  const { abi } = await artifacts.readArtifact("CampusCreditV2");

  const chain = {
    id: CHAIN_ID,
    name: `didlab-${CHAIN_ID}`,
    nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [RPC_URL] } },
  } as const;

  const account = privateKeyToAccount(`0x${PRIVATE_KEY}`);
  const wallet = createWalletClient({ account, chain, transport: http(RPC_URL) });
  const publicClient = createPublicClient({ chain, transport: http(RPC_URL) });

  // Recipients (3 example addresses)
  const recipients = [
    getAddress(account.address), // me
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // another DIDLab acct
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // another DIDLab acct
  ];

  const amounts = recipients.map(() => parseUnits("10", 18));

  // 🟢 Batch airdrop
  const txBatch = await wallet.writeContract({
    address: TOKEN,
    abi,
    functionName: "airdrop",
    args: [recipients, amounts],
  });
  const rBatch = await publicClient.waitForTransactionReceipt({ hash: txBatch });
  console.log("Batch tx:", txBatch, "| gasUsed:", rBatch.gasUsed.toString());

  // 🟢 Individual transfers
  let totalGas = 0n;
  for (let i = 0; i < recipients.length; i++) {
    const tx = await wallet.writeContract({
      address: TOKEN,
      abi,
      functionName: "transfer",
      args: [recipients[i], amounts[i]],
    });
    const rcpt = await publicClient.waitForTransactionReceipt({ hash: tx });
    totalGas += rcpt.gasUsed;
  }
  console.log("Total gas for individual transfers:", totalGas.toString());

  // Compare
  const saved = (Number(totalGas - rBatch.gasUsed) / Number(totalGas) * 100).toFixed(2);
  console.log(`Batch saved ≈ ${saved}% gas vs singles`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
