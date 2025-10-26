import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import "./App.css";

const contractAddress = "0x9683dbf4738892DE8506CC18AF18847F8a6f870d";
const contractABI = [
  {
    "type": "function",
    "name": "buyProperty",
    "inputs": [{"name": "_propertyId", "type": "uint256"}],
    "outputs": [],
    "stateMutability": "payable"
  },
  {
    "type": "function",
    "name": "getProperty",
    "inputs": [{"name": "_propertyId", "type": "uint256"}],
    "outputs": [
      {"name": "", "type": "uint256"},
      {"name": "", "type": "address"},
      {"name": "", "type": "string"},
      {"name": "", "type": "uint256"},
      {"name": "", "type": "bool"}
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "listProperty",
    "inputs": [
      {"name": "_propertyId", "type": "uint256"},
      {"name": "_price", "type": "uint256"}
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "registerProperty",
    "inputs": [
      {"name": "_location", "type": "string"},
      {"name": "_price", "type": "uint256"}
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "propertyCount",
    "inputs": [],
    "outputs": [{"name": "", "type": "uint256"}],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "properties",
    "inputs": [{"name": "", "type": "uint256"}],
    "outputs": [
      {"name": "id", "type": "uint256"},
      {"name": "owner", "type": "address"},
      {"name": "location", "type": "string"},
      {"name": "price", "type": "uint256"},
      {"name": "forSale", "type": "bool"}
    ],
    "stateMutability": "view"
  }
];

function App() {
  const [account, setAccount] = useState(null);
  const [contract, setContract] = useState(null);
  const [provider, setProvider] = useState(null);
  const [registerForm, setRegisterForm] = useState({ location: "", price: "" });
  const [listForm, setListForm] = useState({ id: "", price: "" });
  const [buyForm, setBuyForm] = useState({ id: "", price: "" });
  const [searchId, setSearchId] = useState("");
  const [propertyDetails, setPropertyDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Switch to Sepolia network
  const switchToSepolia = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0xaa36a7' }], // Chain ID for Sepolia in hex
      });
      return true;
    } catch (switchError) {
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0xaa36a7',
              chainName: 'Sepolia',
              rpcUrls: ['https://sepolia.infura.io/v3/'],
              nativeCurrency: {
                name: 'SepoliaETH',
                symbol: 'ETH',
                decimals: 18
              },
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          });
          return true;
        } catch (addError) {
          console.error('Error adding Sepolia network:', addError);
          return false;
        }
      }
      console.error('Error switching to Sepolia:', switchError);
      return false;
    }
  };

  // Connect wallet
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert("Please install MetaMask!");
        return;
      }

      setIsLoading(true);

      // First check if we're on the right network
      const provider = new ethers.BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      
      if (network.chainId !== 11155111n) {
        const switched = await switchToSepolia();
        if (!switched) {
          alert("Please switch to Sepolia network manually!");
          setIsLoading(false);
          return;
        }
      }
      
      // Request account access
      const accounts = await window.ethereum.request({ 
        method: "eth_requestAccounts",
        params: []
      });

      if (!accounts || accounts.length === 0) {
        throw new Error("No accounts found! Please check MetaMask.");
      }

      // Get the signer and create contract instance
      const signer = await provider.getSigner();
      if (!signer) {
        throw new Error("Failed to get signer!");
      }

      // Verify the signer's address matches the connected account
      const signerAddress = await signer.getAddress();
      if (signerAddress.toLowerCase() !== accounts[0].toLowerCase()) {
        throw new Error("Signer address mismatch!");
      }

      // Create and verify contract instance
      const tempContract = new ethers.Contract(contractAddress, contractABI, signer);
      
      // Try to call a view function to verify contract connection
      try {
        await tempContract.propertyCount();
      } catch (err) {
        console.error("Contract verification failed:", err);
        throw new Error("Failed to connect to contract! Please check the network.");
      }

      setAccount(accounts[0]);
      setContract(tempContract);
      setProvider(provider);

      console.log("Connected successfully to:", accounts[0]);
      alert("Wallet connected successfully!");
    } catch (error) {
      console.error("Error connecting wallet:", error);
      setAccount(null);
      setContract(null);
      setProvider(null);
      alert("Error connecting wallet: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Check if MetaMask is already connected
    const checkConnection = async () => {
      if (window.ethereum) {
        try {
          // Check if we're already connected
          const provider = new ethers.BrowserProvider(window.ethereum);
          const accounts = await provider.listAccounts();
          
          if (accounts.length > 0) {
            // Check if we're on the right network
            const network = await provider.getNetwork();
            if (network.chainId === 11155111n) {
              connectWallet();
            } else {
              console.log("Wrong network detected");
              await switchToSepolia();
            }
          } else {
            console.log("No accounts found - user needs to connect");
          }
        } catch (error) {
          console.error("Error in initial connection check:", error);
        }
      } else {
        console.log("MetaMask is not installed");
      }
    };

    // Set up MetaMask event listeners
    const setupEventListeners = () => {
      if (!window.ethereum) return;

      const handleAccountsChanged = async (accounts) => {
        console.log("Accounts changed:", accounts);
        if (accounts.length === 0) {
          // User disconnected
          setAccount(null);
          setContract(null);
          setProvider(null);
        } else {
          // Account changed, reconnect
          await connectWallet();
        }
      };

      const handleChainChanged = async (chainId) => {
        console.log("Network changed:", chainId);
        if (chainId !== "0xaa36a7") { // Sepolia chainId
          setAccount(null);
          setContract(null);
          setProvider(null);
          alert("Please switch to Sepolia network!");
        } else {
          await connectWallet();
        }
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      // Return cleanup function
      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    };

    checkConnection();
    const cleanup = setupEventListeners();

    // Cleanup on component unmount
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  // Register new property
  const registerProperty = async () => {
    try {
      if (!account) {
        alert("Please connect your wallet first!");
        return;
      }

      setIsLoading(true);
      if (!registerForm.location || !registerForm.price) {
        alert("Please enter both location and price");
        return;
      }

      const priceInEth = parseFloat(registerForm.price);
      if (isNaN(priceInEth) || priceInEth <= 0) {
        alert("Please enter a valid price");
        return;
      }

      const tx = await contract.registerProperty(
        registerForm.location,
        ethers.parseEther(registerForm.price.toString())
      );
      
      alert("Transaction submitted! Please wait for confirmation...");
      await tx.wait();
      
      setRegisterForm({ location: "", price: "" });
      alert("Property registered successfully!");
    } catch (error) {
      console.error("Error:", error);
      alert("Error registering property: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // List property for sale
  const listProperty = async () => {
    try {
      if (!account) {
        alert("Please connect your wallet first!");
        return;
      }

      setIsLoading(true);
      if (!listForm.id || !listForm.price) {
        alert("Please enter both property ID and price");
        return;
      }

      // First check if the property exists and is owned by the user
      try {
        const propertyData = await contract.getProperty(listForm.id);
        if (propertyData[1].toLowerCase() !== account.toLowerCase()) {
          alert("You can only list properties that you own!");
          return;
        }
        if (propertyData[4]) {
          alert("This property is already listed for sale!");
          return;
        }
      } catch (error) {
        alert("Property not found! Please check the ID.");
        return;
      }

      const tx = await contract.listProperty(
        listForm.id,
        ethers.parseEther(listForm.price.toString())
      );
      
      alert("Transaction submitted! Please wait for confirmation...");
      await tx.wait();
      
      setListForm({ id: "", price: "" });
      alert("Property listed successfully!");
    } catch (error) {
      console.error("Error:", error);
      if (error.reason === "Already listed") {
        alert("This property is already listed for sale!");
      } else {
        alert("Error listing property: " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Buy property
  const buyProperty = async () => {
    try {
      if (!account) {
        alert("Please connect your wallet first!");
        return;
      }

      setIsLoading(true);
      if (!buyForm.id || !buyForm.price) {
        alert("Please enter both property ID and price");
        return;
      }

      // First check if the property exists and is for sale
      try {
        const propertyData = await contract.getProperty(buyForm.id);
        if (!propertyData[4]) {
          alert("This property is not listed for sale!");
          return;
        }
        if (propertyData[1].toLowerCase() === account.toLowerCase()) {
          alert("You cannot buy your own property!");
          return;
        }
      } catch (error) {
        alert("Property not found! Please check the ID.");
        return;
      }

      const tx = await contract.buyProperty(
        buyForm.id,
        { value: ethers.parseEther(buyForm.price.toString()) }
      );
      
      alert("Transaction submitted! Please wait for confirmation...");
      await tx.wait();
      
      setBuyForm({ id: "", price: "" });
      alert("Property bought successfully!");
    } catch (error) {
      console.error("Error:", error);
      if (error.reason === "Not for sale") {
        alert("This property is not for sale!");
      } else if (error.reason === "Incorrect price") {
        alert("Please provide the correct price for the property!");
      } else {
        alert("Error buying property: " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Get property details
  const getProperty = async () => {
    try {
      if (!account) {
        alert("Please connect your wallet first!");
        return;
      }

      if (!searchId) {
        alert("Please enter a property ID");
        return;
      }

      const data = await contract.getProperty(searchId);
      setPropertyDetails({
        id: data[0],
        owner: data[1],
        location: data[2],
        price: ethers.formatEther(data[3]),
        forSale: data[4]
      });
    } catch (error) {
      console.error("Error:", error);
      if (error.reason === "Property does not exist") {
        alert("Property not found! Please check the ID.");
      } else {
        alert("Error getting property details: " + error.message);
      }
      setPropertyDetails(null);
    }
  };

  return (
    <div className="App">
      <h1>🏠 Blockchain Real Estate DApp</h1>

      {!account ? (
        <button onClick={connectWallet} disabled={isLoading}>
          {isLoading ? "Connecting..." : "Connect MetaMask"}
        </button>
      ) : (
        <div>
          <p>Connected Account: {account}</p>
          <button onClick={() => {
            setAccount(null);
            setContract(null);
            setProvider(null);
          }}>Disconnect</button>
        </div>
      )}

      {isLoading && <p>Transaction in progress...</p>}

      <div className="card">
        <h3>Register Property</h3>
        <input
          type="text"
          placeholder="Location"
          value={registerForm.location}
          onChange={(e) => setRegisterForm({ ...registerForm, location: e.target.value })}
          disabled={isLoading || !account}
        />
        <input
          type="number"
          step="0.0001"
          min="0"
          placeholder="Price (in ETH)"
          value={registerForm.price}
          onChange={(e) => setRegisterForm({ ...registerForm, price: e.target.value })}
          disabled={isLoading || !account}
        />
        <button onClick={registerProperty} disabled={isLoading || !account}>
          {isLoading ? "Processing..." : "Register"}
        </button>
      </div>

      <div className="card">
        <h3>List Property</h3>
        <input
          type="number"
          min="1"
          placeholder="Property ID"
          value={listForm.id}
          onChange={(e) => setListForm({ ...listForm, id: e.target.value })}
          disabled={isLoading || !account}
        />
        <input
          type="number"
          step="0.0001"
          min="0"
          placeholder="Price (in ETH)"
          value={listForm.price}
          onChange={(e) => setListForm({ ...listForm, price: e.target.value })}
          disabled={isLoading || !account}
        />
        <button onClick={listProperty} disabled={isLoading || !account}>
          {isLoading ? "Processing..." : "List for Sale"}
        </button>
      </div>

      <div className="card">
        <h3>Buy Property</h3>
        <input
          type="number"
          min="1"
          placeholder="Property ID"
          value={buyForm.id}
          onChange={(e) => setBuyForm({ ...buyForm, id: e.target.value })}
          disabled={isLoading || !account}
        />
        <input
          type="number"
          step="0.0001"
          min="0"
          placeholder="Price (in ETH)"
          value={buyForm.price}
          onChange={(e) => setBuyForm({ ...buyForm, price: e.target.value })}
          disabled={isLoading || !account}
        />
        <button onClick={buyProperty} disabled={isLoading || !account}>
          {isLoading ? "Processing..." : "Buy"}
        </button>
      </div>

      <div className="card">
        <h3>Get Property Details</h3>
        <input
          type="number"
          min="1"
          placeholder="Property ID"
          value={searchId}
          onChange={(e) => setSearchId(e.target.value)}
          disabled={isLoading || !account}
        />
        <button onClick={getProperty} disabled={isLoading || !account}>
          {isLoading ? "Loading..." : "Get Details"}
        </button>

        {propertyDetails && (
          <div className="property-details">
            <p><b>ID:</b> {propertyDetails.id.toString()}</p>
            <p><b>Owner:</b> {propertyDetails.owner}</p>
            <p><b>Location:</b> {propertyDetails.location}</p>
            <p><b>Price:</b> {propertyDetails.price} ETH</p>
            <p><b>For Sale:</b> {propertyDetails.forSale ? "Yes" : "No"}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;