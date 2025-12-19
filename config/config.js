// Import necessary classes and utilities from Sequelize
const { Sequelize, Model, DataTypes, Op } = require("sequelize");

// Create a new Sequelize instance to connect to the MySQL database
const sequelize = new Sequelize("crud_task", "root", "", {
  dialect: "mysql", // Specify the database dialect
  host: "localhost", // Database host
  port: 3306, // Database port (default MySQL port)
  logging: false, // Disable logging of SQL queries
});

// Create an object to hold Sequelize utilities and the connection
const connection = {};
// Expose the Sequelize library itself
connection.Sequelize = Sequelize;

// Expose the Sequelize instance (used to interact with the database)
connection.sequelize = sequelize;

// Expose the base Model class (used to define models)
connection.model = Model;

// Expose the DataTypes object (used to define column types in models)
connection.datatype = DataTypes;

// Expose the Op object (used for operators in queries, e.g., Op.gt, Op.like)
connection.op = Op;

// Export the connection object so it can be used in other files
module.exports = connection;
