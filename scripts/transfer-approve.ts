import "dotenv/config";
import { artifacts } from "hardhat";
import {
  createWalletClient,
  createPublicClient,
  http,
  parseUnits,
  formatUnits,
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

  const me = getAddress(account.address);
  const you = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"; // another DIDLab/Hardhat account

  // Show balances before
  const balMeBefore = await publicClient.readContract({ address: TOKEN, abi, functionName: "balanceOf", args: [me] });
  const balYouBefore = await publicClient.readContract({ address: TOKEN, abi, functionName: "balanceOf", args: [you] });
  console.log("Before | Me:", formatUnits(balMeBefore as bigint, 18), "CAMP | You:", formatUnits(balYouBefore as bigint, 18), "CAMP");

  // Transfer 100 CAMP
  const tx1 = await wallet.writeContract({
    address: TOKEN,
    abi,
    functionName: "transfer",
    args: [you, parseUnits("100", 18)],
  });
  console.log("transfer tx:", tx1);

  // Approve 50 CAMP
  const tx2 = await wallet.writeContract({
    address: TOKEN,
    abi,
    functionName: "approve",
    args: [you, parseUnits("50", 18)],
  });
  console.log("approve tx:", tx2);

  // Check allowance
  const allowance = await publicClient.readContract({
    address: TOKEN,
    abi,
    functionName: "allowance",
    args: [me, you],
  });
  console.log("Allowance:", formatUnits(allowance as bigint, 18), "CAMP");

  // Show balances after
  const balMeAfter = await publicClient.readContract({ address: TOKEN, abi, functionName: "balanceOf", args: [me] });
  const balYouAfter = await publicClient.readContract({ address: TOKEN, abi, functionName: "balanceOf", args: [you] });
  console.log("After | Me:", formatUnits(balMeAfter as bigint, 18), "CAMP | You:", formatUnits(balYouAfter as bigint, 18), "CAMP");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
