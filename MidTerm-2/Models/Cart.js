// =================================
// MODULE 2: SHOPPING CART MANAGEMENT
// =================================

const cartSchema = new mongoose.Schema({

    userName: {
        type: String,
        required: true
    },

    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
    },

    quantity: {
        type: Number,
        required: true
    },

    addedAt: {
        type: Date,
        default: Date.now
    }

});

const Cart = mongoose.model("Cart", cartSchema);



// POST - ADD PRODUCT TO CART

app.post("/api/cart", async (req, res) => {

    try {

        const { userName, productId, quantity } = req.body;

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const cart = new Cart({
            userName,
            productId,
            quantity
        });

        await cart.save();

        res.status(201).json({
            message: "Product added to cart",
            cart
        });

    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }

});



// GET - RETRIEVE USER CART

app.get("/api/cart/:userName", async (req, res) => {

    try {

        const cart = await Cart.find({
            userName: req.params.userName
        }).populate("productId");

        res.status(200).json({
            message: "Cart items retrieved successfully",
            cart
        });

    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }

});



// GET - RETRIEVE USER CART

app.get("/api/cart/:userName", async (req, res) => {

    try {

        const cart = await Cart.find({
            userName: req.params.userName
        }).populate("productId");

        res.status(200).json({
            message: "Cart items retrieved successfully",
            cart
        });

    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }

});



// DELETE - REMOVE ITEM FROM CART

app.delete("/api/cart/:id", async (req, res) => {

    try {

        const cart = await Cart.findByIdAndDelete(req.params.id);

        if (!cart) {
            return res.status(404).json({
                message: "Cart item not found"
            });
        }

        res.status(200).json({
            message: "Item removed from cart"
        });

    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }

});