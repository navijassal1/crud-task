//internal module
const db = require("../config/config");
//external module
const bcrypt = require("bcrypt");

const { Sequelize, sequelize, model, datatype, op } = db;

class userModel extends model {}

userModel.init(
  {
    id: {
      type: datatype.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    first_name: {
      type: datatype.STRING,
    },
    last_name: {
      type: datatype.STRING,
    },
    slug: {
      type: datatype.STRING,
      allowNull: false,
    },

    email: {
      type: datatype.STRING,
    },
    password: {
      type: datatype.STRING,
    },
    file_src: {
      type: datatype.STRING,
      allowNull: true,
      defaultValue: null,
    },
    is_active :{
      type:datatype.BOOLEAN,
      defaultValue:true
    }
  },
  {
    hooks: {
      beforeCreate: async (userModel, options) => {
        userModel.password = await bcrypt.hash(userModel.password, 10);
      },
    },
    sequelize,
    tableName: "users",
    timestamps: true,
    paranoid: true,
    underscored:true
  }
);

module.exports = userModel;
