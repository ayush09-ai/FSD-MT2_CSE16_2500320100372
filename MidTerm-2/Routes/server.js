
const express = require("express");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());

// MongoDB Connection
mongoose.connect("mongodb://127.0.0.1:27017/ecommerce")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

// =================================
// MODULE 1: PRODUCT MANAGEMENT
// =================================

const productSchema = new mongoose.Schema({
    productName: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true,
        min: 0.01
    },
    stock: {
        type: Number,
        required: true,
        min: 0
    },
    description: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Product = mongoose.model("Product", productSchema);

// POST - Add Product
app.post("/api/products", async (req, res) => {
    try {
        const product = await Product.create(req.body);
        res.status(201).json(product);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// GET - Get All Products
app.get("/api/products", async (req, res) => {
    try {
        const products = await Product.find();
        res.status(200).json(products);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET - Get Product By ID
app.get("/api/products/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json(product);
    } catch (err) {
        res.status(400).json({ message: "Invalid product ID" });
    }
});

// PUT - Update Product
app.put("/api/products/:id", async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json(product);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE - Delete Product
app.delete("/api/products/:id", async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product deleted successfully"
        });
    } catch (err) {
        res.status(400).json({ message: "Invalid product ID" });
    }
});


// =================================
// MODULE 2: SHOPPING CART MANAGEMENT
// =================================

const cartSchema = new mongoose.Schema({
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },
        quantity: {
            type: Number,
            required: true,
            min: 1
        }
    }]
});

const Cart = mongoose.model("Cart", cartSchema);

// POST - Add item to cart
app.post("/api/cart", async (req, res) => {
    try {
        const { productId, quantity } = req.body;

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                message: "Quantity must be at least 1"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        if (product.stock < quantity) {
            return res.status(400).json({
                message: "Insufficient stock"
            });
        }

        let cart = await Cart.findOne();

        if (!cart) {
            cart = new Cart({ items: [] });
        }

        const item = cart.items.find(
            i => i.product.toString() === productId
        );

        if (item) {
            if (item.quantity + quantity > product.stock) {
                return res.status(400).json({
                    message: "Insufficient stock"
                });
            }
            item.quantity += quantity;
        } else {
            cart.items.push({ product: productId, quantity });
        }

        await cart.save();

        res.status(201).json({
            message: "Item added to cart",
            cart
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// GET - View Cart
app.get("/api/cart", async (req, res) => {
    try {
        const cart = await Cart.findOne().populate("items.product");
        res.status(200).json(cart || { items: [] });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT - Update Cart Item Quantity
app.put("/api/cart/:productId", async (req, res) => {
    try {
        const { quantity } = req.body;

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                message: "Invalid quantity"
            });
        }

        const cart = await Cart.findOne();

        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const item = cart.items.find(
            i => i.product.toString() === req.params.productId
        );

        if (!item) {
            return res.status(404).json({ message: "Item not found" });
        }

        const product = await Product.findById(req.params.productId);

        if (!product || quantity > product.stock) {
            return res.status(400).json({
                message: "Insufficient stock"
            });
        }

        item.quantity = quantity;
        await cart.save();

        res.status(200).json({
            message: "Cart updated",
            cart
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE - Remove Cart Item
app.delete("/api/cart/:productId", async (req, res) => {
    try {
        const cart = await Cart.findOne();

        if (!cart) {
            return res.status(404).json({ message: "Cart not found" });
        }

        const oldLength = cart.items.length;

        cart.items = cart.items.filter(
            i => i.product.toString() !== req.params.productId
        );

        if (oldLength === cart.items.length) {
            return res.status(404).json({ message: "Item not found" });
        }

        await cart.save();

        res.status(200).json({
            message: "Item removed from cart",
            cart
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});


// =================================
// MODULE 3: ORDER MANAGEMENT
// =================================

const orderSchema = new mongoose.Schema({
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product"
        },
        quantity: Number,
        price: Number
    }],
    totalAmount: Number,
    orderDate: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        default: "Placed"
    }
});

const Order = mongoose.model("Order", orderSchema);

// POST - Place Order
app.post("/api/orders", async (req, res) => {
    try {
        const cart = await Cart.findOne().populate("items.product");

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                message: "Cart is empty"
            });
        }

        let totalAmount = 0;
        const orderItems = [];

        for (const item of cart.items) {
            const product = item.product;

            if (!product || product.stock < item.quantity) {
                return res.status(400).json({
                    message: "Product unavailable or insufficient stock"
                });
            }

            totalAmount += product.price * item.quantity;

            orderItems.push({
                product: product._id,
                quantity: item.quantity,
                price: product.price
            });
        }

        const order = await Order.create({
            items: orderItems,
            totalAmount
        });

        for (const item of cart.items) {
            await Product.findByIdAndUpdate(item.product._id, {
                $inc: { stock: -item.quantity }
            });
        }

        cart.items = [];
        await cart.save();

        res.status(201).json({
            message: "Order placed successfully",
            order
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET - Get All Orders
app.get("/api/orders", async (req, res) => {
    try {
        const orders = await Order.find().populate("items.product");
        res.status(200).json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET - Get Order By ID
app.get("/api/orders/:id", async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate("items.product");

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json(order);
    } catch (err) {
        res.status(400).json({ message: "Invalid order ID" });
    }
});


// =================================
// START SERVER
// =================================

app.listen(3000, () => {
    console.log("Server running on port 3005");
});
