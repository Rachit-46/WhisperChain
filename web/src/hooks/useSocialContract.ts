import { useContractRead, useContractWrite } from './useContract';
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';
import achievementNFTAbi from '@/lib/abis/AchievementNFT.json';
import socialTokenAbi from '@/lib/abis/SocialToken.json';

const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const NFT_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
const TOKEN_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// TODO: Ensure .env.local is updated with the latest deployed addresses
// const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_SOCIAL_PLATFORM as string;
// const NFT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ACHIEVEMENT_NFT as string;
// const TOKEN_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_SOCIAL_TOKEN as string;

export function useRegisterUser() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'registerUser'
    );

    const registerUser = async (username: string) => {
        await writeContract([username]);
    };

    return { registerUser, isPending, isSuccess, error };
}

export function useUpdateUsername() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'updateUsername'
    );

    const updateUsername = async (newUsername: string) => {
        await writeContract([newUsername]);
    };

    return { updateUsername, isPending, isSuccess, error };
}

export function useGetUserProfile(address?: string) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'users',
        address ? [address] : undefined
    );
}

// Get comprehensive user stats
export function useGetUserStats(address?: string) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'getUserStats',
        address ? [address] : undefined
    );
}

// Get violation score
export function useGetViolationScore(address?: string) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'getViolationScore',
        address ? [address] : undefined
    );
}

// Resolve username to address
export function useResolveUsername(username?: string) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'resolveUsername',
        username ? [username] : undefined
    );
}

// Get username from address
export function useGetUsername(address?: string) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'getUsername',
        address ? [address] : undefined
    );
}


export function useCreateGroup() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'createGroup'
    );

    const createGroup = async (
        name: string,
        isTokenGated: boolean,
        minViolationScore: number,
        maxMembers: number,
        autoJoin: boolean
    ) => {
        await writeContract([
            name,
            isTokenGated,
            BigInt(minViolationScore),
            BigInt(maxMembers),
            autoJoin
        ]);
    };

    return { createGroup, isPending, isSuccess, error };
}

export function useJoinGroup() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'joinGroup'
    );

    const joinGroup = async (groupId: bigint) => {
        await writeContract([groupId]);
    };

    return { joinGroup, isPending, isSuccess, error };
}

export function useApproveJoinRequest() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'approveJoinRequest'
    );

    const approveJoin = async (groupId: bigint, applicant: string) => {
        await writeContract([groupId, applicant]);
    };

    return { approveJoin, isPending, isSuccess, error };
}

export function useRejectJoinRequest() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'rejectJoinRequest'
    );

    const rejectJoin = async (groupId: bigint, applicant: string, reason: string) => {
        await writeContract([groupId, applicant, reason]);
    };

    return { rejectJoin, isPending, isSuccess, error };
}

// Fetch all groups (iterating from 1 to groupCount)
export function useGetGroups() {
    const { data: count } = useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'groupCount'
    );

    return { count: count ? Number(count) : 0 };
}

export function useGetGroup(id: number) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'groups',
        [BigInt(id)]
    );
}

export function useGetPendingRequests(groupId?: number) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'getPendingRequests',
        groupId !== undefined ? [BigInt(groupId)] : undefined
    );
}

export function useIsGroupMember(groupId: number, address?: string) {
    return useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'isGroupMember',
        address ? [BigInt(groupId), address] : undefined
    );
}

// NFT Achievement Hooks
export function useGetUserBadges(address?: string) {
    return useContractRead(
        NFT_ADDRESS,
        achievementNFTAbi.abi,
        'getUserBadges',
        address ? [address] : undefined
    );
}

export function useGetBadgeName(badgeType: number) {
    return useContractRead(
        NFT_ADDRESS,
        achievementNFTAbi.abi,
        'getBadgeName',
        [BigInt(badgeType)]
    );
}

// Tipping Hooks
export function useTipPost() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'tipPost'
    );

    const tipPost = async (postId: string, amount: bigint) => {
        await writeContract([postId, amount]);
    };

    return { tipPost, isPending, isSuccess, error };
}

// Token Approval Hooks
export function useGetAllowance(owner?: string) {
    return useContractRead(
        TOKEN_ADDRESS,
        socialTokenAbi.abi,
        'allowance',
        owner ? [owner, CONTRACT_ADDRESS] : undefined
    );
}

export function useApproveTokens() {
    const { writeContract, isPending, isSuccess, error } = useContractWrite(
        TOKEN_ADDRESS,
        socialTokenAbi.abi,
        'approve'
    );

    const approve = async (amount: bigint) => {
        await writeContract([CONTRACT_ADDRESS, amount]);
    };

    return { approve, isPending, isSuccess, error };
}

