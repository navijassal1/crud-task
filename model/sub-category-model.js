//internal module
const db = require("../config/config");
//external module
const bcrypt = require("bcrypt");

const { Sequelize, sequelize, model, datatype, op } = db;

class subCategoryModel extends model {}

subCategoryModel.init(
  {
    id: {
      type: datatype.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    category_id: {
      type: datatype.INTEGER,
    },

    sub_category_name: {
      type: datatype.STRING,
    },

    slug: {
      type: datatype.STRING,
      allowNull: false,
    },
    
    description: {
      type: datatype.STRING,
    },
    is_active: {
      type: datatype.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    sequelize,
    tableName: "sub_categories",
    freezeTableName: true,
    timestamps: true,
    paranoid: true,
    underscored: true,
  }
);

module.exports = subCategoryModel;
