import express from 'express';
import cors from 'cors';
import multer from 'multer';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { sendEmail } from './mailer.js';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

const itemSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        category: { type: String, required: true },
        price: { type: Number, required: true },
        imageUrl: { type: String, required: true },
        status: { type: String, default: 'available' },
        description: { type: String, default: '', maxlength: 100 },
        sellerEmail: { type: String, required: true },
    },
    { timestamps: true }
);

const orderSchema = new mongoose.Schema(
    {
        itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
        itemTitle: { type: String },
        itemPrice: { type: Number },
        sellerEmail: { type: String },
        emailSent: { type: Boolean, default: false },
        buyerName: { type: String, required: true },
        buyerContact: { type: String, default: '' },
    },
    { timestamps: true }
);

const Item = mongoose.model('Item', itemSchema);
const Order = mongoose.model('Order', orderSchema);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

app.get('/api/items', async (req, res) => {
    try {
        const { category, search } = req.query;
        const filter = { status: 'available' };

        if (category && category !== 'All') {
            filter.category = category;
        }
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }

        const rows = await Item.find(filter).select('-sellerEmail').sort({ createdAt: -1 });
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/items', upload.single('image'), async (req, res) => {
    try {
        const { title, category, price, description, sellerEmail } = req.body;
        if (!title || !category || price === undefined || typeof sellerEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sellerEmail.trim())) {
            return res.status(400).json({ error: 'Title, category, price, and a valid seller email are required.' });
        }

        const imageUrl = req.file
            ? `/uploads/${req.file.filename}`
            : 'https://images.unsplash.com/photo-1586769852044-692d6e3703f0?w=500';

        const created = await Item.create({
            title,
            category,
            price: parseFloat(price),
            description: description || '',
            imageUrl,
            sellerEmail: sellerEmail.trim(),
        });
        res.status(201).json(created);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/orders', async (req, res) => {
    try {
        const { itemId, buyerName, buyerContact } = req.body;
        if (!mongoose.isValidObjectId(itemId) || typeof buyerName !== 'string' || !buyerName.trim() || typeof buyerContact !== 'string' || !buyerContact.trim()) {
            return res.status(400).json({ error: 'Missing required reservation fields.' });
        }

        const lockedItem = await Item.findOneAndUpdate(
            { _id: itemId, status: 'available' },
            { $set: { status: 'reserved' } },
            { new: true }
        );

        if (!lockedItem) {
            return res.status(409).json({ error: 'Item is no longer available.' });
        }

        if (!lockedItem.sellerEmail) {
            await Item.updateOne({ _id: lockedItem._id }, { $set: { status: 'available' } });
            return res.status(409).json({ error: 'This older listing has no seller email. Please ask the seller to relist it.' });
        }

        let order;
        try {
            order = await Order.create({
                itemId: lockedItem._id,
                itemTitle: lockedItem.title,
                itemPrice: lockedItem.price,
                sellerEmail: lockedItem.sellerEmail,
                buyerName: buyerName.trim(),
                buyerContact: buyerContact.trim(),
            });
        } catch (err) {
            await Item.updateOne({ _id: lockedItem._id }, { $set: { status: 'available' } });
            throw err;
        }

        try {
            await Item.findByIdAndDelete(lockedItem._id);
        } catch (err) {
            console.error('Could not delete reserved item:', err.message);
        }

        let emailSent = false;
        try {
            await sendEmail(
                lockedItem.sellerEmail,
                'UniTrade - Item Reserved!',
                `Hello Seller,\n\nYour item has been reserved.\n\nProduct: ${lockedItem.title}\nPrice: ₹${lockedItem.price}\nBuyer Name: ${buyerName}\nBuyer Contact: ${buyerContact}\n\nPlease contact the buyer to complete the deal.\n\nTeam UniTrade`
            );
            emailSent = true;
        } catch (err) {
            console.error('Email failed:', err.message);
        }
        try {
            await Order.updateOne({ _id: order._id }, { $set: { emailSent } });
        } catch (err) {
            console.error('Could not save email status:', err.message);
        }
        res.status(201).json({ message: 'Reservation successful!', orderId: order._id, emailSent });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/items/:id', async (req, res) => {
    try {
        const deleted = await Item.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ error: 'Item not found.' });
        }
        res.json({ message: 'Item deleted.' });
    } catch (err) {
        res.status(400).json({ error: 'Invalid item ID.' });
    }
});

mongoose
    .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unitrade')
    .then(() => {
        console.log('Connected to MongoDB.');
        app.listen(PORT, () => {
            console.log(`Backend server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err);
    });