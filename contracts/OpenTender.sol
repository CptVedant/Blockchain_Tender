// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract OpenTender {
    address public immutable authority = msg.sender;
    uint256 public getTenderCount;

    struct Tender {
        uint256 id;
        string title;
        string department;
        string category;
        uint256 estimatedBudget;
        string documentIpfsCid;
        bytes32 specHash;
        address admin;
        uint256 commitDeadline;
        uint256 revealDeadline;
        uint256 createdAt;
        address winningVendor;
        uint256 winningBidAmount;
        uint256 totalBidsCommitted;
        uint256 totalBidsRevealed;
    }

    struct Bid {
        bytes32 commitment;
        string documentCid;
        uint256 amount;
    }

    mapping(uint256 => Tender) private tenders;
    mapping(uint256 => mapping(address => Bid)) public bids;
    mapping(uint256 => address) private leader;

    event TenderCreated(uint256 indexed id);
    event BidCommitted(uint256 indexed id, address indexed vendor, bytes32 commitment);
    event BidRevealed(uint256 indexed id, address indexed vendor, uint256 amount);
    event TenderAwarded(uint256 indexed id, address indexed vendor, uint256 amount);

    modifier onlyAuthority() {
        require(msg.sender == authority, "Authority required");
        _;
    }

    function createTender(
        string calldata title, string calldata department, string calldata category,
        uint256 budget, string calldata cid, bytes32 specHash,
        uint256 commitSeconds, uint256 revealSeconds
    ) external onlyAuthority returns (uint256 id) {
        require(bytes(title).length > 0 && bytes(department).length > 0 &&
            bytes(category).length > 0 && bytes(cid).length > 0, "Missing metadata");
        require(budget > 0 && commitSeconds > 0 && revealSeconds > 0, "Invalid budget or duration");
        require(specHash == keccak256(abi.encode(title, department, category, budget, cid, commitSeconds, revealSeconds)), "Invalid specification");
        id = ++getTenderCount;
        Tender storage t = tenders[id];
        t.id = id;
        t.title = title;
        t.department = department;
        t.category = category;
        t.estimatedBudget = budget;
        t.documentIpfsCid = cid;
        t.specHash = specHash;
        t.admin = msg.sender;
        t.createdAt = block.timestamp;
        t.commitDeadline = block.timestamp + commitSeconds;
        t.revealDeadline = t.commitDeadline + revealSeconds;
        emit TenderCreated(id);
    }

    function getTender(uint256 id) external view returns (Tender memory) {
        require(tenders[id].id != 0, "Unknown tender");
        return tenders[id];
    }

    enum Phase { Unknown, Commit, Reveal, Evaluation, Awarded }

    function getTenderState(uint256 id) public view returns (Phase) {
        Tender storage t = tenders[id];
        require(t.id != 0, "Unknown tender");
        if (t.winningVendor != address(0)) return Phase.Awarded;
        if (block.timestamp < t.commitDeadline) return Phase.Commit;
        if (block.timestamp < t.revealDeadline) return Phase.Reveal;
        return Phase.Evaluation;
    }

    function submitCommitment(uint256 id, bytes32 digest, string calldata cid) external {
        require(getTenderState(id) == Phase.Commit, "Commit window closed");
        require(msg.sender != authority, "Authority cannot bid");
        require(digest != bytes32(0) && bytes(cid).length > 0, "Incomplete bid");
        require(bids[id][msg.sender].commitment == bytes32(0), "Already committed");
        bids[id][msg.sender] = Bid(digest, cid, 0);
        tenders[id].totalBidsCommitted++;
        emit BidCommitted(id, msg.sender, digest);
    }

    function revealBid(uint256 id, uint256 amount, bytes32 salt) external {
        require(getTenderState(id) == Phase.Reveal, "Outside reveal window");
        Bid storage bid = bids[id][msg.sender];
        require(amount > 0 && bid.amount == 0, "Invalid or repeated reveal");
        require(bid.commitment == keccak256(abi.encodePacked(id, msg.sender, amount, salt)), "Commitment mismatch");
        bid.amount = amount;
        tenders[id].totalBidsRevealed++;
        // Equal prices retain the first confirmed reveal.
        if (leader[id] == address(0) || amount < bids[id][leader[id]].amount) {
            leader[id] = msg.sender;
        }
        emit BidRevealed(id, msg.sender, amount);
    }

    function finalizeTender(uint256 id) external onlyAuthority {
        require(getTenderState(id) == Phase.Evaluation, "Not ready for award");
        address winner = leader[id];
        require(winner != address(0), "No valid reveals");
        Tender storage t = tenders[id];
        t.winningVendor = winner;
        t.winningBidAmount = bids[id][winner].amount;
        emit TenderAwarded(id, winner, t.winningBidAmount);
    }
}
