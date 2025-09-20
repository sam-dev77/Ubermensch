// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title AcademicCertificateRegistry
 * @dev Smart contract for storing and verifying academic certificate hashes on the blockchain
 */
contract AcademicCertificateRegistry is Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;
    
    // Counter for certificate IDs
    Counters.Counter private _certificateIds;
    
    // Structure to store certificate information
    struct Certificate {
        uint256 id;
        string certHash;
        address issuer;
        uint256 timestamp;
        bool isValid;
        string institutionCode;
        string metadataURI; // Optional: IPFS hash for additional metadata
    }
    
    // Mapping from certificate hash to certificate data
    mapping(string => Certificate) private certificates;
    
    // Mapping from certificate ID to certificate hash
    mapping(uint256 => string) private certificateIdToHash;
    
    // Mapping to store authorized institution addresses
    mapping(address => bool) public authorizedInstitutions;
    
    // Mapping to store institution codes to addresses
    mapping(string => address) public institutionAddresses;
    
    // Array to keep track of all certificate hashes
    string[] private allCertificateHashes;
    
    // Events
    event CertificateAdded(
        uint256 indexed certificateId,
        string indexed certHash,
        address indexed issuer,
        string institutionCode,
        uint256 timestamp
    );
    
    event CertificateRevoked(
        string indexed certHash,
        address indexed revoker,
        uint256 timestamp
    );
    
    event InstitutionAuthorized(
        address indexed institution,
        string institutionCode,
        address indexed authorizer
    );
    
    event InstitutionRevoked(
        address indexed institution,
        string institutionCode,
        address indexed revoker
    );
    
    // Modifiers
    modifier onlyAuthorizedInstitution() {
        require(authorizedInstitutions[msg.sender], "Not an authorized institution");
        _;
    }
    
    modifier certificateExists(string memory _certHash) {
        require(certificates[_certHash].timestamp > 0, "Certificate does not exist");
        _;
    }
    
    modifier certificateNotExists(string memory _certHash) {
        require(certificates[_certHash].timestamp == 0, "Certificate already exists");
        _;
    }
    
    constructor() {}
    
    /**
     * @dev Authorize an institution to add certificates
     * @param _institution Address of the institution
     * @param _institutionCode Unique code for the institution
     */
    function authorizeInstitution(
        address _institution, 
        string memory _institutionCode
    ) external onlyOwner {
        require(_institution != address(0), "Invalid institution address");
        require(bytes(_institutionCode).length > 0, "Institution code cannot be empty");
        require(institutionAddresses[_institutionCode] == address(0), "Institution code already exists");
        
        authorizedInstitutions[_institution] = true;
        institutionAddresses[_institutionCode] = _institution;
        
        emit InstitutionAuthorized(_institution, _institutionCode, msg.sender);
    }
    
    /**
     * @dev Revoke institution authorization
     * @param _institution Address of the institution
     * @param _institutionCode Institution code to revoke
     */
    function revokeInstitution(
        address _institution,
        string memory _institutionCode
    ) external onlyOwner {
        require(authorizedInstitutions[_institution], "Institution not authorized");
        require(institutionAddresses[_institutionCode] == _institution, "Institution code mismatch");
        
        authorizedInstitutions[_institution] = false;
        delete institutionAddresses[_institutionCode];
        
        emit InstitutionRevoked(_institution, _institutionCode, msg.sender);
    }
    
    /**
     * @dev Add a new certificate hash to the blockchain
     * @param _certHash Hash of the certificate
     * @param _institutionCode Code of the issuing institution
     * @param _metadataURI Optional IPFS hash for additional metadata
     */
    function addCertificate(
        string memory _certHash,
        string memory _institutionCode,
        string memory _metadataURI
    ) external onlyAuthorizedInstitution certificateNotExists(_certHash) nonReentrant {
        require(bytes(_certHash).length > 0, "Certificate hash cannot be empty");
        require(bytes(_institutionCode).length > 0, "Institution code cannot be empty");
        require(institutionAddresses[_institutionCode] == msg.sender, "Institution code mismatch");
        
        _certificateIds.increment();
        uint256 newCertificateId = _certificateIds.current();
        
        certificates[_certHash] = Certificate({
            id: newCertificateId,
            certHash: _certHash,
            issuer: msg.sender,
            timestamp: block.timestamp,
            isValid: true,
            institutionCode: _institutionCode,
            metadataURI: _metadataURI
        });
        
        certificateIdToHash[newCertificateId] = _certHash;
        allCertificateHashes.push(_certHash);
        
        emit CertificateAdded(
            newCertificateId,
            _certHash,
            msg.sender,
            _institutionCode,
            block.timestamp
        );
    }
    
    /**
     * @dev Batch add multiple certificate hashes
     * @param _certHashes Array of certificate hashes
     * @param _institutionCode Code of the issuing institution
     */
    function batchAddCertificates(
        string[] memory _certHashes,
        string memory _institutionCode
    ) external onlyAuthorizedInstitution nonReentrant {
        require(_certHashes.length > 0, "Empty certificate array");
        require(_certHashes.length <= 100, "Too many certificates in batch");
        require(institutionAddresses[_institutionCode] == msg.sender, "Institution code mismatch");
        
        for (uint256 i = 0; i < _certHashes.length; i++) {
            string memory certHash = _certHashes[i];
            require(bytes(certHash).length > 0, "Certificate hash cannot be empty");
            require(certificates[certHash].timestamp == 0, "Duplicate certificate hash in batch");
            
            _certificateIds.increment();
            uint256 newCertificateId = _certificateIds.current();
            
            certificates[certHash] = Certificate({
                id: newCertificateId,
                certHash: certHash,
                issuer: msg.sender,
                timestamp: block.timestamp,
                isValid: true,
                institutionCode: _institutionCode,
                metadataURI: ""
            });
            
            certificateIdToHash[newCertificateId] = certHash;
            allCertificateHashes.push(certHash);
            
            emit CertificateAdded(
                newCertificateId,
                certHash,
                msg.sender,
                _institutionCode,
                block.timestamp
            );
        }
    }
    
    /**
     * @dev Verify if a certificate hash exists and is valid
     * @param _certHash Hash of the certificate to verify
     * @return bool True if certificate exists and is valid
     */
    function verifyCertificate(string memory _certHash) external view returns (bool) {
        return certificates[_certHash].timestamp > 0 && certificates[_certHash].isValid;
    }
    
    /**
     * @dev Get detailed certificate information
     * @param _certHash Hash of the certificate
     * @return Certificate struct with all details
     */
    function getCertificateDetails(string memory _certHash) external view certificateExists(_certHash) returns (Certificate memory) {
        return certificates[_certHash];
    }
    
    /**
     * @dev Get certificate information by ID
     * @param _certificateId ID of the certificate
     * @return Certificate struct with all details
     */
    function getCertificateById(uint256 _certificateId) external view returns (Certificate memory) {
        require(_certificateId > 0 && _certificateId <= _certificateIds.current(), "Invalid certificate ID");
        string memory certHash = certificateIdToHash[_certificateId];
        return certificates[certHash];
    }
    
    /**
     * @dev Revoke a certificate (mark as invalid)
     * @param _certHash Hash of the certificate to revoke
     */
    function revokeCertificate(string memory _certHash) external certificateExists(_certHash) {
        Certificate storage cert = certificates[_certHash];
        require(cert.issuer == msg.sender || msg.sender == owner(), "Not authorized to revoke");
        require(cert.isValid, "Certificate already revoked");
        
        cert.isValid = false;
        
        emit CertificateRevoked(_certHash, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Get total number of certificates
     * @return uint256 Total certificate count
     */
    function getTotalCertificates() external view returns (uint256) {
        return _certificateIds.current();
    }
    
    /**
     * @dev Get certificates by institution
     * @param _institutionCode Code of the institution
     * @param _offset Starting index for pagination
     * @param _limit Number of certificates to return
     * @return string[] Array of certificate hashes
     */
    function getCertificatesByInstitution(
        string memory _institutionCode,
        uint256 _offset,
        uint256 _limit
    ) external view returns (string[] memory) {
        require(_limit > 0 && _limit <= 100, "Invalid limit");
        
        // Count certificates for this institution
        uint256 count = 0;
        for (uint256 i = 0; i < allCertificateHashes.length; i++) {
            string memory hash = allCertificateHashes[i];
            if (keccak256(abi.encodePacked(certificates[hash].institutionCode)) == keccak256(abi.encodePacked(_institutionCode))) {
                count++;
            }
        }
        
        require(_offset < count, "Offset out of range");
        
        uint256 remaining = count - _offset;
        uint256 resultSize = remaining > _limit ? _limit : remaining;
        string[] memory result = new string[](resultSize);
        
        uint256 found = 0;
        uint256 resultIndex = 0;
        
        for (uint256 i = 0; i < allCertificateHashes.length && resultIndex < resultSize; i++) {
            string memory hash = allCertificateHashes[i];
            if (keccak256(abi.encodePacked(certificates[hash].institutionCode)) == keccak256(abi.encodePacked(_institutionCode))) {
                if (found >= _offset) {
                    result[resultIndex] = hash;
                    resultIndex++;
                }
                found++;
            }
        }
        
        return result;
    }
    
    /**
     * @dev Check if an institution is authorized
     * @param _institution Address of the institution
     * @return bool True if authorized
     */
    function isInstitutionAuthorized(address _institution) external view returns (bool) {
        return authorizedInstitutions[_institution];
    }
    
    /**
     * @dev Get institution address by code
     * @param _institutionCode Code of the institution
     * @return address Address of the institution
     */
    function getInstitutionAddress(string memory _institutionCode) external view returns (address) {
        return institutionAddresses[_institutionCode];
    }
    
    /**
     * @dev Emergency function to pause contract (only owner)
     */
    function emergencyStop() external onlyOwner {
        // Implementation for emergency stop if needed
        // This could involve pausing certain functions
    }
}
