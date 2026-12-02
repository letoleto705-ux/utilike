'use strict';

// Preço e imagem da variação publicada, com os dados do produto como fallback.
function catalogVariant(product, variantId) {
  const variants = Array.isArray(product?.variantes) ? product.variantes : [];
  const variant = variantId ? variants.find(item => String(item?.id ?? item?.vid ?? '') === variantId) : null;
  const valid = variants.length ? Boolean(variant)
    : !variantId || String(product?.cjVariantId ?? '') === variantId;
  const variantPrice = Number(variant?.precoPor ?? variant?.preco ?? variant?.price);
  return {
    valid,
    required: variants.length > 0 && !variantId,
    soldOut: variant?.estoque != null && Number(variant.estoque) <= 0,
    price: Number.isFinite(variantPrice) && variantPrice > 0
      ? variantPrice : Number(product?.precoPor ?? product?.preco ?? product?.price),
    image: variant?.imagem || variant?.image || variant?.img || product?.imagem || product?.image || ''
  };
}

module.exports = catalogVariant;
