const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Variant = require("../models/Variants");
const { createVariantDocument } = require("./variant.service");

const createProduct = async({ 
    name, 
    description, 
    price, 
    category,
    type,
    stock,
    variants
}) => {
    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        const existingCategory = await Category.findById(category).session(session);
        if(!existingCategory) {
            const error = new Error("Category id not found");
            error.statusCode = 404;
            error.code = "CATEGORY_NOT_FOUND";
            
            throw error;
        }

        const [product] = await Product.create(
            [{
                name,
                description,
                price,
                category,
                type,
                stock
            }], {
                session
            }
        );

        if(type === "variable") {
            for (const variant of variants) {
                await createVariantDocument(
                    {
                        productId: product._id,
                        sku: variant.sku,
                        attributes: variant.attributes,
                        price: variant.price,
                        stock: variant.stock,
                        session
                    });
            }
        }
        
        await session.commitTransaction();

        return {
            id: product._id,
            name: product.name,
            description: product.description,
            price: product.price,
            category: product.category,
            type: product.type,
            stock: product.stock,
        };
    } catch (error) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }
        throw error;
    } finally {
        await session.endSession();
    }
};

// Find all products and populate the category field
const getAllProducts = async() => {
    const products = await Product.find().populate("category");
    return products;
};

const getProductById = async(productId) => {
    if(!mongoose.Types.ObjectId.isValid(productId)){
        const error = new Error("Invalid format Id");
        error.statusCode = 400;
        error.code = "INVALID_MONGO_ID_FORMAT";

        throw error;
    }
    const product = await Product.findById(productId).populate("category");
    if(!product) {
        const error = new Error("Product not found");
        error.statusCode = 404;
        error.code = "PRODUCT_NOT_FOUND";

        throw error;
    }

    return product;
};

const updateProduct = async({ productId, name, description, price, category }) => {
    if(!mongoose.Types.ObjectId.isValid(productId)){
        const error = new Error("Invalid format of Id");
        error.statusCode = 400;
        error.code = "INVALID_FORMAT";

        throw error;
    }
    const product = await Product.findById(productId);
    if(!product){
        const error = new Error("Product not found");
        error.statusCode = 404;
        error.code = "PRODUCT_NOT_FOUND";

        throw error;
    }

    const updateData = {};

    if(name !== undefined){
            updateData.name = name;
    }

    if(description !== undefined){
        updateData.description = description;
    }

    if(price !== undefined){
        if(product.type === "variable"){
            const error = new Error("Price cannot be updated for a variable product");
            error.statusCode = 400;
            error.code = "VARIABLE_PRODUCT_PRICE_NOT_ALLOWED"

            throw error;
        }
        updateData.price = price;
    }

    if(category !== undefined){
        const categoryDoc = await Category.findById(category);
        if(!categoryDoc) {
            const error = new Error("Category not found");
            error.statusCode = 404;
            error.code = "CATEGORY_NOT_FOUND";

            throw error;
        }
        updateData.category = category;
    }

    if(Object.keys(updateData).length === 0){
        const error = new Error("Update at least one field");
        error.statusCode = 400;
        error.code = "NO_FIELD_UPDATED";

        throw error;
    }

    const newDetails = await Product.findByIdAndUpdate(productId, updateData, { returnDocument: "after" , runValidators: true });

    return newDetails;
}

const deleteProduct = async(productId) => {
    if(!mongoose.Types.ObjectId.isValid(productId)){
        const error = new Error("Invalid format of Id");
        error.statusCode = 400;
        error.code = "INVALID_FORMAT_OF_MONGOID";

        throw error;
    }

    const session = await mongoose.startSession();

    try {
        session.startTransaction();
        const product = await Product.findById(productId).session(session);
        if(!product){
            const error = new Error("Product not found");
            error.statusCode = 404;
            error.code = "PRODUCT_NOT_FOUND";

            throw error;
        }

        // Delete all variants of the product
        await Variant.deleteMany({ product: productId }, { session });

        const deletedProduct = await Product.findByIdAndDelete( productId, {session});

        await session.commitTransaction();

        return deletedProduct;
    } catch (error) {
        if(session.inTransaction()){
            await session.abortTransaction();
        }
        throw error;
    }finally {
        await session.endSession();
    }
}

module.exports = { createProduct, getAllProducts, getProductById, updateProduct, deleteProduct };
