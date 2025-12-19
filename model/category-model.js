//internal module
const db = require("../config/config");
//external module
const bcrypt = require("bcrypt");

const { Sequelize, sequelize, model, datatype, op } = db;

class categoryModel extends model {}

categoryModel.init(
  {
    id: {
      type: datatype.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: datatype.INTEGER,
    },

    category_name: {
      type: datatype.STRING,
    },

    slug: {
      type: datatype.STRING,
      allowNull: false,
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
    sequelize,
    tableName: "categories",
    freezeTableName: true,
    timestamps: true,
    paranoid: true,
    underscored: true,
  }
);

module.exports = categoryModel;
