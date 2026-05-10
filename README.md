# Airi Music Server

Node.js + Express + MongoDB server for the Airi Music App.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI and other settings
   ```

3. **Start MongoDB:**
   ```bash
   # Make sure MongoDB is running on localhost:27017
   # Or update MONGODB_URI in .env
   ```

4. **Run the server:**
   ```bash
   npm start
   # Or for development with auto-reload:
   npm run dev
   ```

## API Endpoints

### Upload Song
```bash
POST /api/v1/songs/upload
Content-Type: multipart/form-data

Fields:
- file: (required) Audio file (MP3, M4A, FLAC, WAV, AAC, OGG)
- artworkFile: (optional) Image file for artwork
- title: Song title
- artist: Artist name
- category: English|Hindi|Punjabi|Romantic|Sad|Dance|Lofi|Other
- language: Language code
- tags: Comma-separated tags
- duration: Duration in seconds
```

**Example with curl:**
```bash
curl -X POST http://localhost:3000/api/v1/songs/upload \
  -F "file=@song.mp3" \
  -F "artworkFile=@artwork.jpg" \
  -F "title=My Song" \
  -F "artist=Artist Name" \
  -F "category=Romantic" \
  -F "language=English" \
  -F "tags=love,romantic,chill"
```

### List Songs
```bash
GET /api/v1/songs?language=Hindi&category=Romantic&search=love&page=1&limit=50
```

### Get Song by ID
```bash
GET /api/v1/songs/:id
```

### Delete Song
```bash
DELETE /api/v1/songs/:id
```

## Postman Collection

Import the following into Postman:

**Upload Song Request:**
- Method: POST
- URL: `http://localhost:3000/api/v1/songs/upload`
- Body Type: form-data
- Fields:
  - file: [File] (select audio file)
  - artworkFile: [File] (optional, select image)
  - title: "Test Song"
  - artist: "Test Artist"
  - category: "Romantic"
  - language: "English"
  - tags: "test,example"

## AWS S3 Configuration (Optional)

To use S3 for file storage instead of local filesystem:

1. Set `PUT_S3=true` in `.env`
2. Add AWS credentials:
   ```
   AWS_ACCESS_KEY_ID=your_key
   AWS_SECRET_ACCESS_KEY=your_secret
   AWS_REGION=us-east-1
   S3_BUCKET_NAME=your-bucket-name
   ```

3. Update `routes/songs.js` to use S3 upload logic (see AWS SDK documentation)

## File Structure

```
server/
├── index.js              # Main server file
├── models/
│   └── song.model.js     # Mongoose song schema
├── routes/
│   └── songs.js          # Song API routes
├── uploads/             # Local file storage (created automatically)
├── .env                 # Environment variables (create from .env.example)
└── package.json
```

## Notes

- Maximum file size: 50MB
- Supported audio formats: MP3, M4A, FLAC, WAV, AAC, OGG
- Files are stored in `server/uploads/` directory
- MongoDB connection string can be configured in `.env`

