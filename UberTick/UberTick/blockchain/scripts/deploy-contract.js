const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('Starting deployment of AcademicCertificateRegistry...');

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log('Deploying contracts with account:', deployer.address);
  console.log('Account balance:', (await deployer.getBalance()).toString());

  // Deploy the contract
  const AcademicCertificateRegistry = await ethers.getContractFactory('AcademicCertificateRegistry');
  console.log('Deploying AcademicCertificateRegistry...');
  
  const contract = await AcademicCertificateRegistry.deploy();
  await contract.deployed();

  console.log('AcademicCertificateRegistry deployed to:', contract.address);
  console.log('Transaction hash:', contract.deployTransaction.hash);

  // Wait for a few block confirmations
  console.log('Waiting for block confirmations...');
  await contract.deployTransaction.wait(5);
  console.log('Contract deployment confirmed');

  // Verify contract on Etherscan if on mainnet/testnet
  if (network.name !== 'hardhat' && network.name !== 'localhost') {
    console.log('Verifying contract on Etherscan...');
    try {
      await hre.run('verify:verify', {
        address: contract.address,
        constructorArguments: [],
      });
      console.log('Contract verified on Etherscan');
    } catch (error) {
      console.error('Error verifying contract:', error.message);
    }
  }

  // Save deployment information
  const deploymentInfo = {
    network: network.name,
    contractAddress: contract.address,
    deployerAddress: deployer.address,
    transactionHash: contract.deployTransaction.hash,
    blockNumber: contract.deployTransaction.blockNumber,
    gasUsed: contract.deployTransaction.gasLimit?.toString(),
    timestamp: new Date().toISOString(),
  };

  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, '../deployments');
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  // Save deployment info to file
  const deploymentFile = path.join(deploymentsDir, `${network.name}-deployment.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`Deployment info saved to ${deploymentFile}`);

  // Save ABI for frontend use
  const artifact = await hre.artifacts.readArtifact('AcademicCertificateRegistry');
  const abiFile = path.join(deploymentsDir, 'AcademicCertificateRegistry-ABI.json');
  fs.writeFileSync(abiFile, JSON.stringify(artifact.abi, null, 2));
  console.log(`Contract ABI saved to ${abiFile}`);

  // Create .env template with contract address
  const envTemplate = `# Blockchain Configuration
BLOCKCHAIN_RPC_URL=http://localhost:8545
CONTRACT_ADDRESS=${contract.address}
BLOCKCHAIN_PRIVATE_KEY=your_private_key_here
`;

  const envTemplateFile = path.join(__dirname, '../.env.template');
  fs.writeFileSync(envTemplateFile, envTemplate);
  console.log(`Environment template created at ${envTemplateFile}`);

  // If this is a local deployment, set up some test institutions
  if (network.name === 'hardhat' || network.name === 'localhost') {
    console.log('\nSetting up test institutions...');
    
    // Get additional test accounts
    const [, institution1, institution2] = await ethers.getSigners();
    
    try {
      // Authorize test institutions
      await contract.authorizeInstitution(institution1.address, 'JH001');
      console.log(`Authorized institution JH001 at address: ${institution1.address}`);
      
      await contract.authorizeInstitution(institution2.address, 'JH002');
      console.log(`Authorized institution JH002 at address: ${institution2.address}`);

      // Add some test certificates
      const testCertificates = [
        'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6',
        'b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a1',
        'c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a1b2',
      ];

      // Connect to contract with institution1
      const contractAsInst1 = contract.connect(institution1);
      
      for (let i = 0; i < testCertificates.length; i++) {
        const certHash = testCertificates[i];
        await contractAsInst1.addCertificate(certHash, 'JH001', '');
        console.log(`Added test certificate: ${certHash}`);
      }

      console.log('Test setup completed successfully!');

    } catch (error) {
      console.error('Error setting up test data:', error.message);
    }
  }

  console.log('\n=== Deployment Summary ===');
  console.log(`Network: ${network.name}`);
  console.log(`Contract Address: ${contract.address}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Block Number: ${contract.deployTransaction.blockNumber}`);
  console.log('==========================');
}

// Error handling
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n=== Deployment Failed ===');
    console.error(error);
    console.log('========================');
    process.exit(1);
  });
