import assert from 'node:assert/strict'
import test from 'node:test'
import {buildOrderItems, OrderInputError} from '../services/orderPricing.js'
import {buildCatalogQuery, CatalogQueryError} from '../services/catalogSearch.js'

const catalogProduct = {
    _id: '507f1f77bcf86cd799439011',
    name: 'NexCart shirt',
    price: 250,
    image: ['shirt.png'],
    sizes: ['S', 'M'],
    stockQuantity: 4,
}

test('builds order lines from catalog data and ignores client-supplied price fields', () => {
    const items = buildOrderItems([{
        productId: catalogProduct._id,
        size: 'M',
        quantity: 2,
        name: 'Forged name',
        price: 0.01,
    }], new Map([[catalogProduct._id, catalogProduct]]))

    assert.deepEqual(items, [{
        productId: catalogProduct._id,
        name: catalogProduct.name,
        price: catalogProduct.price,
        image: catalogProduct.image,
        size: 'M',
        quantity: 2,
    }])
})

test('rejects empty carts and products no longer in the catalog', () => {
    assert.throws(() => buildOrderItems([], new Map()), OrderInputError)
    assert.throws(() => buildOrderItems([{
        productId: catalogProduct._id,
        size: 'S',
        quantity: 1,
    }], new Map()), /no longer available/)
})

test('rejects unavailable sizes and invalid quantities', () => {
    const products = new Map([[catalogProduct._id, catalogProduct]])

    assert.throws(() => buildOrderItems([{
        productId: catalogProduct._id,
        size: 'XXL',
        quantity: 1,
    }], products), /size is not available/)

    for (const quantity of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => buildOrderItems([{
            productId: catalogProduct._id,
            size: 'S',
            quantity,
        }], products), OrderInputError)
    }
})

test('rejects quantities exceeding current inventory', () => {
    assert.throws(() => buildOrderItems([{
        productId: catalogProduct._id,
        size: 'S',
        quantity: 5,
    }], new Map([[catalogProduct._id, catalogProduct]])), /Insufficient stock/)
})

test('builds a paginated catalog query from combined filters', () => {
    assert.deepEqual(buildCatalogQuery({
        q:'shirt',
        category:'Men,Women',
        subCategory:'Topwear',
        minPrice:'100',
        maxPrice:'500',
        sort:'price_asc',
        page:'2',
        limit:'10',
    }), {
        filter:{
            name:{$regex:'shirt',$options:'i'},
            category:{$in:['Men','Women']},
            subCategory:{$in:['Topwear']},
            price:{$gte:100,$lte:500},
        },
        sort:{price:1,_id:1},
        page:2,
        limit:10,
        skip:10,
    })
})

test('escapes search text and rejects invalid catalog query parameters', () => {
    assert.deepEqual(buildCatalogQuery({q:'.*'}).filter.name, {
        $regex:'\\.\\*',
        $options:'i',
    })
    assert.throws(() => buildCatalogQuery({sort:'name'}), CatalogQueryError)
    assert.throws(() => buildCatalogQuery({category:'Unknown'}), CatalogQueryError)
    assert.throws(() => buildCatalogQuery({page:'0'}), CatalogQueryError)
    assert.throws(() => buildCatalogQuery({minPrice:'200',maxPrice:'100'}), CatalogQueryError)
})
