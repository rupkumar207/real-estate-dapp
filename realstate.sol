// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract RealEstate {
    struct Property {
        uint256 id;
        address owner;
        string location;
        uint256 price;
        bool forSale;
    }

    uint256 public propertyCount = 0;
    mapping(uint256 => Property) public properties;

    event PropertyRegistered(uint256 propertyId, address owner, string location, uint256 price);
    event PropertyListed(uint256 propertyId, uint256 price);
    event PropertySold(uint256 propertyId, address oldOwner, address newOwner, uint256 price);

    function registerProperty(string memory _location, uint256 _price) public {
        propertyCount++;
        properties[propertyCount] = Property(propertyCount, msg.sender, _location, _price, false);
        emit PropertyRegistered(propertyCount, msg.sender, _location, _price);
    }

    function listProperty(uint256 _propertyId, uint256 _price) public {
        Property storage prop = properties[_propertyId];
        require(msg.sender == prop.owner, "Only owner can list property");
        require(!prop.forSale, "Already listed");
        prop.forSale = true;
        prop.price = _price;
        emit PropertyListed(_propertyId, _price);
    }

    function buyProperty(uint256 _propertyId) public payable {
        Property storage prop = properties[_propertyId];
        require(prop.forSale, "Not for sale");
        require(msg.value == prop.price, "Incorrect price");

        address oldOwner = prop.owner;
        prop.owner = msg.sender;
        prop.forSale = false;
        payable(oldOwner).transfer(msg.value);

        emit PropertySold(_propertyId, oldOwner, msg.sender, prop.price);
    }

    function getProperty(uint256 _propertyId)
        public
        view
        returns (uint256, address, string memory, uint256, bool)
    {
        Property memory prop = properties[_propertyId];
        return (prop.id, prop.owner, prop.location, prop.price, prop.forSale);
    }
}
