//internal module
const db = require("../config/config");
//external module
const bcrypt = require("bcrypt");

const { Sequelize, sequelize, model, datatype, op } = db;

class subCategoryImagesModel extends model {}

subCategoryImagesModel.init(
  {
    id: {
      type: datatype.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    sub_category_id: {
      type: datatype.INTEGER,
    },
    file_src: {
      type: datatype.STRING,
      allowNull: true,
      defaultValue: null,
    },
  },
  {
    sequelize,
    tableName: "sub_category_images",
    freezeTableName: true,
    timestamps: true,
    paranoid: true,
    underscored: true,
  }
);

module.exports = subCategoryImagesModel;
