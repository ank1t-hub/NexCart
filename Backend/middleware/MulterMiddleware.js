import multer from 'multer'
import {randomUUID} from 'node:crypto'
import {extname} from 'node:path'

const extensionMimeTypes = new Map([
    ['.jpg','image/jpeg'],
    ['.jpeg','image/jpeg'],
    ['.png','image/png'],
    ['.webp','image/webp'],
])

const storage = multer.diskStorage({
    filename(req,file,callback) {
        callback(null,`${randomUUID()}${extname(file.originalname).toLowerCase()}`)
    },
})

const upload = multer({
    storage,
    limits:{fileSize:5 * 1024 * 1024,files:4},
    fileFilter(req,file,callback) {
        const extension = extname(file.originalname).toLowerCase()
        if (extensionMimeTypes.get(extension) !== file.mimetype) {
            return callback(new Error('Only matching JPEG, PNG, or WebP image files are allowed'))
        }
        return callback(null,true)
    },
})

export default upload
