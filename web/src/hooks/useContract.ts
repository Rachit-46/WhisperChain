import { useState, useEffect } from 'react';
import { ethers, Contract } from 'ethers';
import { useWallet } from '@/contexts/WalletContext';

// Hook to get a contract instance
export function useContract(address: string, abi: any) {
    const { signer, provider } = useWallet();
    const [contract, setContract] = useState<Contract | null>(null);

    useEffect(() => {
        if (signer && address && abi) {
            const contractInstance = new ethers.Contract(address, abi, signer);
            setContract(contractInstance);
        } else if (provider && address && abi) {
            const contractInstance = new ethers.Contract(address, abi, provider);
            setContract(contractInstance);
        }
    }, [signer, provider, address, abi]);

    return contract;
}

// Hook for reading contract data
export function useContractRead<T = any>(
    address: string,
    abi: any,
    functionName: string,
    args?: any[]
) {
    const { provider } = useWallet();
    const [data, setData] = useState<T | undefined>(undefined);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    const refetch = async () => {
        if (!provider || !address || !abi || !functionName) return;

        setIsLoading(true);
        setError(null);

        try {
            const contract = new ethers.Contract(address, abi, provider);
            // Use getFunction to properly resolve the ABI fragment
            const func = contract.getFunction(functionName);

            // Check if we have enough arguments
            const requiredArgs = func.fragment.inputs.length;
            const providedArgs = (args || []).length;

            if (providedArgs < requiredArgs) {
                // Not enough arguments, skip call
                return;
            }

            const result = await func(...(args || []));
            setData(result);
        } catch (err: any) {
            console.error(`Error reading ${functionName}:`, err);
            setError(err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        refetch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [provider, address, functionName, JSON.stringify(args, (_, v) => typeof v === 'bigint' ? v.toString() : v)]);

    return { data, isLoading, error, refetch };
}

// Hook for writing to contracts
export function useContractWrite(address: string, abi: any, functionName: string) {
    const { signer } = useWallet();
    const [isPending, setIsPending] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const [txHash, setTxHash] = useState<string | null>(null);

    const writeContract = async (args: any[] = [], overrides: any = {}) => {
        if (!signer || !address || !abi) {
            throw new Error('Wallet not connected');
        }

        setIsPending(true);
        setIsSuccess(false);
        setError(null);
        setTxHash(null);

        try {
            const contract = new ethers.Contract(address, abi, signer);
            // Use getFunction to properly resolve the ABI fragment
            const func = contract.getFunction(functionName);
            const tx = await func(...args, overrides);
            setTxHash(tx.hash);

            const receipt = await tx.wait();
            setIsSuccess(true);
            return receipt;
        } catch (err: any) {
            console.error(`Error calling ${functionName}:`, err);
            setError(err);
            throw err;
        } finally {
            setIsPending(false);
        }
    };

    const reset = () => {
        setIsPending(false);
        setIsSuccess(false);
        setError(null);
        setTxHash(null);
    };

    return { writeContract, isPending, isSuccess, error, txHash, reset };
}

// Hook for contract events
export function useContractEvent(
    address: string,
    abi: any,
    eventName: string,
    callback: (event: any) => void
) {
    const { provider } = useWallet();

    useEffect(() => {
        if (!provider || !address || !abi || !eventName) return;

        const contract = new ethers.Contract(address, abi, provider);

        contract.on(eventName, callback);

        return () => {
            contract.off(eventName, callback);
        };
    }, [provider, address, eventName, callback]);
}
