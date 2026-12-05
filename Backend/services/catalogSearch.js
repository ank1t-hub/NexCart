const allowedCategories = new Set(['Men', 'Women', 'Kids'])
const allowedSubCategories = new Set(['Topwear', 'Bottomwear', 'Winterwear'])
const allowedParameters = new Set([
    'q',
    'category',
    'subCategory',
    'minPrice',
    'maxPrice',
    'sort',
    'page',
    'limit',
])

export class CatalogQueryError extends Error {
    constructor(message) {
        super(message)
        this.name = 'CatalogQueryError'
    }
}

const readString = (query, key) => {
    const value = query[key]
    if (value === undefined) {
        return ''
    }
    if (typeof value !== 'string') {
        throw new CatalogQueryError(`Invalid ${key} parameter`)
    }
    return value.trim()
}

const parseNumber = (query, key) => {
    const value = readString(query, key)
    if (!value) {
        return undefined
    }
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 0) {
        throw new CatalogQueryError(`${key} must be a non-negative number`)
    }
    return parsed
}

const parsePageValue = (query, key, fallback, maximum) => {
    const value = readString(query, key)
    if (!value) {
        return fallback
    }
    if (!/^\d+$/.test(value)) {
        throw new CatalogQueryError(`${key} must be a positive whole number`)
    }
    const parsed = Number(value)
    if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
        throw new CatalogQueryError(`${key} is outside the allowed range`)
    }
    return parsed
}

const parseOptions = (query, key, allowedValues) => {
    const value = readString(query, key)
    if (!value) {
        return []
    }
    const options = [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))]
    if (options.some((item) => !allowedValues.has(item))) {
        throw new CatalogQueryError(`Invalid ${key} filter`)
    }
    return options
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const buildCatalogQuery = (query) => {
    const unknownParameters = Object.keys(query).filter((key) => !allowedParameters.has(key))
    if (unknownParameters.length > 0) {
        throw new CatalogQueryError(`Unsupported search parameter: ${unknownParameters[0]}`)
    }

    const filter = {}
    const search = readString(query, 'q')
    if (search.length > 100) {
        throw new CatalogQueryError('Search text must be 100 characters or fewer')
    }
    if (search) {
        filter.name = {$regex:escapeRegex(search),$options:'i'}
    }

    const categories = parseOptions(query, 'category', allowedCategories)
    if (categories.length > 0) {
        filter.category = {$in:categories}
    }

    const subCategories = parseOptions(query, 'subCategory', allowedSubCategories)
    if (subCategories.length > 0) {
        filter.subCategory = {$in:subCategories}
    }

    const minPrice = parseNumber(query, 'minPrice')
    const maxPrice = parseNumber(query, 'maxPrice')
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
        throw new CatalogQueryError('minPrice cannot be greater than maxPrice')
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
        filter.price = {}
        if (minPrice !== undefined) {
            filter.price.$gte = minPrice
        }
        if (maxPrice !== undefined) {
            filter.price.$lte = maxPrice
        }
    }

    const sortOption = readString(query, 'sort') || 'newest'
    const sortOptions = {
        newest:{date:-1,_id:-1},
        price_asc:{price:1,_id:1},
        price_desc:{price:-1,_id:-1},
    }
    if (!Object.hasOwn(sortOptions, sortOption)) {
        throw new CatalogQueryError('Invalid sort option')
    }

    const page = parsePageValue(query, 'page', 1, 1000000)
    const limit = parsePageValue(query, 'limit', 12, 50)

    return {
        filter,
        sort:sortOptions[sortOption],
        page,
        limit,
        skip:(page - 1) * limit,
    }
}
