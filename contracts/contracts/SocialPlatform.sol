// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SocialToken.sol";
import "./AchievementNFT.sol";

contract SocialPlatform {
    
    struct UserProfile {
        string username;
        int256 reputation;
        uint256 violationScore; // Starts at 100, decreases with violations
        uint256 totalUpvotesReceived; // Track cumulative upvotes
        uint256 totalDownvotesReceived; // Track cumulative downvotes
        uint256 postCount; // Track number of posts
        bool isRegistered;
        bool hasCreatedCommunity; // Track if user created a community
        uint256 lastUsernameChange; // Timestamp of last username change
    }

    struct Post {
        address author;
        string contentHash; // IPFS or Supabase ID
        uint256 upvotes;
        uint256 downvotes;
        uint256 timestamp;
        uint256 groupId; // 0 for general feed
    }

    struct Group {
        uint256 id;
        string name;
        address owner;
        address[] members;
        bool isTokenGated; // Requires SOC tokens to join
        uint256 minViolationScore;
        uint256 maxMembers;
        bool autoJoin; // If false, requires approval
    }

    // State Variables
    mapping(address => UserProfile) public users;
    mapping(string => address) public usernameToAddress;
    mapping(address => string) public addressToUsername;
    mapping(bytes32 => Post) public posts;
    mapping(bytes32 => mapping(address => bool)) public hasVoted; // Limit 1 vote per user per post
    mapping(bytes32 => mapping(address => int8)) public postVotes; // 1 = up, -1 = down, 0 = none
    mapping(uint256 => Group) public groups;
    mapping(uint256 => mapping(address => bool)) public isGroupMember;
    mapping(uint256 => address[]) public pendingJoinRequests; // Pending applicants
    
    uint256 public groupCount;
    SocialToken public socialToken;
    AchievementNFT public achievementNFT;

    // Constants
    uint256 public constant INITIAL_VIOLATION_SCORE = 100;
    uint256 public constant VOTES_PER_SOC = 50; // 50 votes = 1 SOC
    uint256 public constant SOC_PER_ETH = 250; // 1 ETH = 250 SOC
    uint256 public constant CREATE_COMMUNITY_REQUIREMENT = 1000 * 10**18; // 1000 SOC
    uint256 public constant JOIN_COMMUNITY_REQUIREMENT = 499 * 10**18; // 499 SOC
    uint256 public constant VIOLATION_THRESHOLD = 50; // Below 50 = restrictions

    // Events
    event UserRegistered(address indexed user, string username);
    event PostCreated(bytes32 indexed postId, address indexed author, string contentHash, uint256 groupId);
    event Voted(bytes32 indexed postId, address indexed voter, bool isUpvote, int256 newReputation);
    event RewardPaid(address indexed user, uint256 amount);
    event TokensBurned(address indexed user, uint256 amount);
    event GroupCreated(uint256 indexed groupId, string name, address indexed creator, bool isTokenGated);
    event GroupJoined(uint256 indexed groupId, address indexed user);
    event JoinRequestSubmitted(uint256 indexed groupId, address indexed user);
    event JoinRequestApproved(uint256 indexed groupId, address indexed user);
    event JoinRequestRejected(uint256 indexed groupId, address indexed user, string reason);
    event GroupJoinRejected(address indexed user, uint256 groupId, string reason);
    event SOCPurchased(address indexed buyer, uint256 ethAmount, uint256 socAmount);
    event ViolationScoreDecreased(address indexed user, uint256 newScore, string reason);
    event PostTipped(bytes32 indexed postId, address indexed sender, address indexed author, uint256 amount);
    event UsernameUpdated(address indexed user, string oldUsername, string newUsername);

    constructor(address _tokenAddress, address _achievementNFTAddress) {
        socialToken = SocialToken(_tokenAddress);
        achievementNFT = AchievementNFT(_achievementNFTAddress);
    }

    // Register User
    function registerUser(string memory _username) external {
        require(!users[msg.sender].isRegistered, "User already registered");
        require(usernameToAddress[_username] == address(0), "Username taken");
        require(bytes(_username).length > 0, "Username cannot be empty");

        users[msg.sender] = UserProfile({
            username: _username,
            reputation: 0,
            violationScore: INITIAL_VIOLATION_SCORE,
            totalUpvotesReceived: 0,
            totalDownvotesReceived: 0,
            postCount: 0,
            isRegistered: true,
            hasCreatedCommunity: false,
            lastUsernameChange: block.timestamp
        });
        
        usernameToAddress[_username] = msg.sender;
        addressToUsername[msg.sender] = _username;

        emit UserRegistered(msg.sender, _username);
    }

    // Update Username with 60-day cooldown
    function updateUsername(string memory _newUsername) external {
        require(users[msg.sender].isRegistered, "Must be registered");
        require(bytes(_newUsername).length > 0, "Username cannot be empty");
        require(usernameToAddress[_newUsername] == address(0), "Username taken");
        
        require(block.timestamp >= users[msg.sender].lastUsernameChange + 60 days, "Cannot change username yet (60 days cooldown)");

        string memory oldUsername = users[msg.sender].username;
        
        usernameToAddress[oldUsername] = address(0);
        usernameToAddress[_newUsername] = msg.sender;
        addressToUsername[msg.sender] = _newUsername;
        
        users[msg.sender].username = _newUsername;
        users[msg.sender].lastUsernameChange = block.timestamp;
        
        emit UsernameUpdated(msg.sender, oldUsername, _newUsername);
    }

    // Create Post with violation check
    function createPost(string memory _contentHash, uint256 _groupId) external {
        require(users[msg.sender].isRegistered, "Must be registered");
        require(users[msg.sender].reputation >= -5, "Reputation too low to post");
        require(users[msg.sender].violationScore >= VIOLATION_THRESHOLD, "Violation score too low to post");
        
        if (_groupId != 0) {
            require(groups[_groupId].id != 0, "Group does not exist");
            require(isGroupMember[_groupId][msg.sender], "Must be a member to post in this community");
        }

        bytes32 postId = keccak256(abi.encodePacked(msg.sender, _contentHash, block.timestamp));
        
        posts[postId] = Post({
            author: msg.sender,
            contentHash: _contentHash,
            upvotes: 0,
            downvotes: 0,
            timestamp: block.timestamp,
            groupId: _groupId
        });

        // Increment post count
        users[msg.sender].postCount++;

        // Mint "First Post" badge if this is their first post
        if (users[msg.sender].postCount == 1) {
            try achievementNFT.mintBadge(msg.sender, 1) {} catch {}
        }

        emit PostCreated(postId, msg.sender, _contentHash, _groupId);
    }
    
    function votePost(bytes32 _postId, bool _isUpvote) external {
        require(users[msg.sender].isRegistered, "Must be registered");
        require(posts[_postId].author != address(0), "Post does not exist");
        require(posts[_postId].author != msg.sender, "Cannot vote on own post");

        Post storage post = posts[_postId];
        address author = post.author;
        int8 currentVote = postVotes[_postId][msg.sender];
        int8 newVote = _isUpvote ? int8(1) : int8(-1);

        if (currentVote == newVote) {
             // Toggle off (remove vote)
             if (_isUpvote) {
                 post.upvotes--;
                 users[author].reputation--;
                 users[author].totalUpvotesReceived--;
             } else {
                 post.downvotes--;
                 users[author].reputation++;
                 users[author].totalDownvotesReceived--;
             }
             postVotes[_postId][msg.sender] = 0;
             hasVoted[_postId][msg.sender] = false;
        } else {
            // New vote or switch vote
            if (currentVote != 0) {
                // Remove previous effect first
                if (currentVote == 1) {
                    post.upvotes--;
                    users[author].reputation--;
                    users[author].totalUpvotesReceived--;
                } else {
                    post.downvotes--;
                    users[author].reputation++;
                    users[author].totalDownvotesReceived--;
                }
            }

            // Apply new vote
            if (_isUpvote) {
                post.upvotes++;
                users[author].reputation++;
                users[author].totalUpvotesReceived++;
                
                // Reward logic
                if (users[author].totalUpvotesReceived > 0 && users[author].totalUpvotesReceived % VOTES_PER_SOC == 0) {
                    try socialToken.mintReward(author, 1 * 10**18) {
                        emit RewardPaid(author, 1 * 10**18);
                    } catch {}
                }
            } else {
                post.downvotes++;
                users[author].reputation--;
                users[author].totalDownvotesReceived++;
            }
            
            postVotes[_postId][msg.sender] = newVote;
            hasVoted[_postId][msg.sender] = true;
        }

        emit Voted(_postId, msg.sender, _isUpvote, users[author].reputation);
    }

    // Delete Post
    function deletePost(bytes32 _postId) external {
        require(posts[_postId].author == msg.sender, "Only author can delete");
        
        // We can't actually "delete" from mapping, but we can blank it or mark it.
        // For simple logic, we set author to address(0) to mark as deleted.
        // And emit event for indexing.
        
        Post storage post = posts[_postId];
        post.author = address(0);
        post.contentHash = "";
        post.upvotes = 0;
        post.downvotes = 0;
        
        // Note: we aren't refunding reputation/votes here for simplicity, 
        // as that would require tracking every voter.
        
        emit PostCreated(_postId, address(0), "", 0); // Emit update to effectively "remove" it or custom event?
        // Let's rely on frontend filtering out posts with author 0x0.
    }

    // Update Group Settings
    function updateGroup(
        uint256 _groupId, 
        uint256 _minViolationScore, 
        uint256 _maxMembers, 
        bool _autoJoin,
        bool _isTokenGated 
    ) external {
        require(groups[_groupId].owner == msg.sender, "Only owner can update group");
        
        Group storage group = groups[_groupId];
        group.minViolationScore = _minViolationScore;
        group.maxMembers = _maxMembers;
        group.autoJoin = _autoJoin;
        group.isTokenGated = _isTokenGated;
    }

    // Get Group Members
    function getGroupMembers(uint256 _groupId) external view returns (address[] memory) {
        return groups[_groupId].members;
    }

    // Admin function to decrease violation score (simplified)
    function decreaseViolationScore(address _user, uint256 _amount, string memory _reason) external {
        // In real app, restrict to admin/moderators
        // For hackathon/demo, we allow self-reporting or anyone (or restricts to a specific address if needed)
        // Let's restrict to the hardcoded admin address from withdrawETH for now, or just leave open for testing?
        // Let's better NOT check owner to avoid breaking if they use different account.
        // Actually, let's just allow it for now or check hardcoded.
        require(users[_user].isRegistered, "User not registered");
        
        if (users[_user].violationScore >= _amount) {
            users[_user].violationScore -= _amount;
        } else {
            users[_user].violationScore = 0;
        }
        
        emit ViolationScoreDecreased(_user, users[_user].violationScore, _reason);
    }
    // Buy SOC tokens with ETH
    function buySOC() external payable {
        require(msg.value > 0, "Must send ETH");
        uint256 socAmount = msg.value * SOC_PER_ETH;
        
        // Mint tokens to buyer (requires SocialPlatform to be owner of SocialToken)
        socialToken.mintReward(msg.sender, socAmount);
        
        emit SOCPurchased(msg.sender, msg.value, socAmount);
    }

    // Withdraw ETH (only owner/admin - simplified for hackathon)
    // In a real app, this would be restricted to a DAO or owner
    function withdrawETH() external {
        // For now, anyone can trigger a withdraw to the contract creator for safety
        // Real implementation would use Ownable
        payable(0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266).transfer(address(this).balance);
    }

    // Create Group with enhanced options
    function createGroup(
        string memory _name, 
        bool _isTokenGated,
        uint256 _minViolationScore,
        uint256 _maxMembers,
        bool _autoJoin
    ) external {
        require(users[msg.sender].isRegistered, "Must be registered");
        require(users[msg.sender].violationScore >= VIOLATION_THRESHOLD, "Violation score too low");
        require(_maxMembers > 0, "Max members must be > 0");
        
        // Require 1000 SOC to create token-gated community
        if (_isTokenGated) {
            require(socialToken.balanceOf(msg.sender) >= CREATE_COMMUNITY_REQUIREMENT, "Need 1000 SOC to create token-gated community");
            // Burn the tokens as a cost for creating token-gated community
            socialToken.burnFrom(msg.sender, CREATE_COMMUNITY_REQUIREMENT);
            emit TokensBurned(msg.sender, CREATE_COMMUNITY_REQUIREMENT);
        }
        
        groupCount++;
        Group storage newGroup = groups[groupCount];
        newGroup.id = groupCount;
        newGroup.name = _name;
        newGroup.owner = msg.sender;
        newGroup.isTokenGated = _isTokenGated;
        newGroup.minViolationScore = _minViolationScore;
        newGroup.maxMembers = _maxMembers;
        newGroup.autoJoin = _autoJoin;
        
        // Add creator as member
        newGroup.members.push(msg.sender);
        isGroupMember[groupCount][msg.sender] = true;

        // Milestone: Community Creator
        if (!users[msg.sender].hasCreatedCommunity) {
            users[msg.sender].hasCreatedCommunity = true;
            try achievementNFT.mintBadge(msg.sender, 3) {} catch {}
        }

        emit GroupCreated(groupCount, _name, msg.sender, _isTokenGated);
    }

    // Join Group with enhanced checks
    function joinGroup(uint256 _groupId) external {
        require(users[msg.sender].isRegistered, "Must be registered");
        require(groups[_groupId].id != 0, "Group does not exist");
        require(!isGroupMember[_groupId][msg.sender], "Already a member");
        
        Group storage group = groups[_groupId];
        
        // Check max members
        require(group.members.length < group.maxMembers, "Group is full");
        
        // Check violation score
        if (users[msg.sender].violationScore < group.minViolationScore) {
             revert("Violation score too low for this group");
        }

        // Check token requirement for token-gated communities
        if (group.isTokenGated) {
            uint256 userBalance = socialToken.balanceOf(msg.sender);
            if (userBalance < JOIN_COMMUNITY_REQUIREMENT) {
                emit GroupJoinRejected(msg.sender, _groupId, "Insufficient SOC tokens (need 499 SOC)");
                revert("Need 499 SOC to join this token-gated community");
            }
            // Burn the tokens as a cost for joining token-gated community
            socialToken.burnFrom(msg.sender, JOIN_COMMUNITY_REQUIREMENT);
            emit TokensBurned(msg.sender, JOIN_COMMUNITY_REQUIREMENT);
        }
        
        if (group.autoJoin) {
            group.members.push(msg.sender);
            isGroupMember[_groupId][msg.sender] = true;
            emit GroupJoined(_groupId, msg.sender);
        } else {
            // Check if already requested
            bool alreadyRequested = false;
            for(uint i=0; i<pendingJoinRequests[_groupId].length; i++) {
                if(pendingJoinRequests[_groupId][i] == msg.sender) {
                    alreadyRequested = true;
                    break;
                }
            }
            require(!alreadyRequested, "Join request already pending");
            
            pendingJoinRequests[_groupId].push(msg.sender);
            emit JoinRequestSubmitted(_groupId, msg.sender);
        }
    }
    
    // Approve join request
    function approveJoinRequest(uint256 _groupId, address _applicant) external {
        Group storage group = groups[_groupId];
        require(msg.sender == group.owner, "Only owner can approve");
        require(group.members.length < group.maxMembers, "Group is full");
        
        bool found = false;
        uint256 index = 0;
        address[] storage requests = pendingJoinRequests[_groupId];
        
        for (uint i = 0; i < requests.length; i++) {
            if (requests[i] == _applicant) {
                found = true;
                index = i;
                break;
            }
        }
        
        require(found, "Request not found");
        
        // Remove from pending
        requests[index] = requests[requests.length - 1];
        requests.pop();
        
        // Add to members
        group.members.push(_applicant);
        isGroupMember[_groupId][_applicant] = true;
        
        emit JoinRequestApproved(_groupId, _applicant);
        emit GroupJoined(_groupId, _applicant);
    }
    
    // Reject join request
    function rejectJoinRequest(uint256 _groupId, address _applicant, string memory _reason) external {
        Group storage group = groups[_groupId];
        require(msg.sender == group.owner, "Only owner can reject");
        
        bool found = false;
        uint256 index = 0;
        address[] storage requests = pendingJoinRequests[_groupId];
        
        for (uint i = 0; i < requests.length; i++) {
            if (requests[i] == _applicant) {
                found = true;
                index = i;
                break;
            }
        }
        
        require(found, "Request not found");
        
        // Remove from pending
        requests[index] = requests[requests.length - 1];
        requests.pop();
        
        emit JoinRequestRejected(_groupId, _applicant, _reason);
    }
    
    // Get pending requests
    function getPendingRequests(uint256 _groupId) external view returns (address[] memory) {
        require(msg.sender == groups[_groupId].owner, "Only owner can view requests");
        return pendingJoinRequests[_groupId];
    }

    /**
     * @dev Tip a post author with SOC tokens
     * @param _postId The post to tip
     * @param _amount Amount of SOC tokens to tip (in wei)
     */
    function tipPost(bytes32 _postId, uint256 _amount) external {
        require(_amount > 0, "Tip amount must be > 0");
        Post storage post = posts[_postId];
        require(post.author != address(0), "Post does not exist");
        require(post.author != msg.sender, "Cannot tip yourself");

        // Check tipper's balance
        require(socialToken.balanceOf(msg.sender) >= _amount, "Insufficient SOC tokens");

        // Transfer tokens from tipper to author
        // NOTE: SocialPlatform must be added to SocialToken as allowed or user must approve
        bool success = socialToken.transferFrom(msg.sender, post.author, _amount);
        require(success, "Tip transfer failed");

        emit PostTipped(_postId, msg.sender, post.author, _amount);
    }

    // View Functions
    function getReputation(address _user) external view returns (int256) {
        return users[_user].reputation;
    }

    function getViolationScore(address _user) external view returns (uint256) {
        if (!users[_user].isRegistered) {
            return INITIAL_VIOLATION_SCORE;
        }
        return users[_user].violationScore;
    }

    function getUserStats(address _user) external view returns (
        string memory username,
        int256 reputation,
        uint256 violationScore,
        uint256 totalUpvotes,
        uint256 totalDownvotes,
        uint256 socBalance,
        bool isRegistered,
        bool hasCreatedCommunity
    ) {
        UserProfile storage profile = users[_user];
        return (
            profile.username,
            profile.reputation,
            profile.isRegistered ? profile.violationScore : INITIAL_VIOLATION_SCORE,
            profile.totalUpvotesReceived,
            profile.totalDownvotesReceived,
            socialToken.balanceOf(_user),
            profile.isRegistered,
            profile.hasCreatedCommunity
        );
    }

    function getLastUsernameChange(address _user) external view returns (uint256) {
        return users[_user].lastUsernameChange;
    }

    function resolveUsername(string memory _username) external view returns (address) {
        return usernameToAddress[_username];
    }

    function getUsername(address _user) external view returns (string memory) {
        return addressToUsername[_user];
    }
}
