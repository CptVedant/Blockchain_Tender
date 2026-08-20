// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title TenderCommitReveal
 * @notice Sealed-bid public procurement with a two-phase commit-reveal protocol.
 *
 * Phase 1 (Commit): bidders submit keccak256(abi.encodePacked(amount, secret)).
 *   Nobody — not the authority, not a validator — can read the amount.
 * Phase 2 (Reveal): after the commit deadline, bidders submit (amount, secret).
 *   The contract recomputes the digest and rejects any mismatch.
 * Award: finalize() picks the lowest valid revealed bid (L1). No discretion.
 * Milestones: payments are released only against on-chain verified milestones.
 */
contract TenderCommitReveal {
    enum Phase {
        Commit,
        Reveal,
        Awarded
    }

    struct Bid {
        bytes32 commitment;
        uint256 amount;
        bool revealed;
        bool valid;
    }

    struct Milestone {
        string label;
        uint256 amount;
        bool verified;
        bool paid;
    }

    address public immutable authority;
    string public tenderRef;
    uint256 public estimatedValue;
    uint256 public commitDeadline;
    uint256 public revealDeadline;

    address public winner;
    uint256 public winningAmount;
    bool public finalized;

    address[] public bidders;
    mapping(address => Bid) public bids;
    Milestone[] public milestones;

    event BidCommitted(address indexed bidder, bytes32 commitment);
    event BidRevealed(address indexed bidder, uint256 amount, bool valid);
    event ContractAwarded(address indexed winner, uint256 amount);
    event MilestoneVerified(uint256 indexed index);
    event MilestonePaid(uint256 indexed index, uint256 amount);

    modifier onlyAuthority() {
        require(msg.sender == authority, "not authority");
        _;
    }

    constructor(
        string memory _tenderRef,
        uint256 _estimatedValue,
        uint256 _commitDuration,
        uint256 _revealDuration
    ) {
        authority = msg.sender;
        tenderRef = _tenderRef;
        estimatedValue = _estimatedValue;
        commitDeadline = block.timestamp + _commitDuration;
        revealDeadline = commitDeadline + _revealDuration;
    }

    function phase() public view returns (Phase) {
        if (finalized) return Phase.Awarded;
        if (block.timestamp <= commitDeadline) return Phase.Commit;
        return Phase.Reveal;
    }

    /// @notice Lock a sealed bid. The plaintext amount never touches the chain.
    function commitBid(bytes32 commitment) external {
        require(block.timestamp <= commitDeadline, "commit window closed");
        require(commitment != bytes32(0), "empty commitment");
        require(bids[msg.sender].commitment == bytes32(0), "already committed");

        bids[msg.sender] = Bid({commitment: commitment, amount: 0, revealed: false, valid: false});
        bidders.push(msg.sender);
        emit BidCommitted(msg.sender, commitment);
    }

    /// @notice Reveal the sealed bid; the contract itself verifies the digest.
    function revealBid(uint256 amount, string calldata secret) external {
        require(block.timestamp > commitDeadline, "reveal not open");
        require(block.timestamp <= revealDeadline, "reveal window closed");

        Bid storage bid = bids[msg.sender];
        require(bid.commitment != bytes32(0), "no commitment");
        require(!bid.revealed, "already revealed");

        bool ok = keccak256(abi.encodePacked(amount, secret)) == bid.commitment;
        bid.revealed = true;
        bid.valid = ok;
        bid.amount = ok ? amount : 0;

        emit BidRevealed(msg.sender, amount, ok);
    }

    /// @notice Award to the lowest valid revealed bidder. Deterministic, no human input.
    function finalize() external {
        require(block.timestamp > revealDeadline, "reveal still open");
        require(!finalized, "already finalized");

        uint256 lowest = type(uint256).max;
        address lowestBidder;

        for (uint256 i = 0; i < bidders.length; i++) {
            Bid storage bid = bids[bidders[i]];
            if (bid.valid && bid.amount < lowest) {
                lowest = bid.amount;
                lowestBidder = bidders[i];
            }
        }

        require(lowestBidder != address(0), "no valid bids");
        winner = lowestBidder;
        winningAmount = lowest;
        finalized = true;
        emit ContractAwarded(lowestBidder, lowest);
    }

    function addMilestone(string calldata label, uint256 amount) external onlyAuthority {
        milestones.push(Milestone({label: label, amount: amount, verified: false, paid: false}));
    }

    function verifyMilestone(uint256 index) external onlyAuthority {
        require(finalized, "not awarded");
        Milestone storage m = milestones[index];
        require(!m.verified, "already verified");
        m.verified = true;
        emit MilestoneVerified(index);
    }

    /// @notice Payment is unblockable once a milestone is verified on-chain.
    function releaseMilestonePayment(uint256 index) external {
        Milestone storage m = milestones[index];
        require(m.verified, "milestone not verified");
        require(!m.paid, "already paid");
        require(address(this).balance >= m.amount, "insufficient escrow");

        m.paid = true;
        emit MilestonePaid(index, m.amount);
        payable(winner).transfer(m.amount);
    }

    function bidderCount() external view returns (uint256) {
        return bidders.length;
    }

    function milestoneCount() external view returns (uint256) {
        return milestones.length;
    }

    receive() external payable {}
}
