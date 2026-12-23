export function mapStorefrontCategories(categories, presentationCategories = []) {
  if (!Array.isArray(categories)) return [];

  const presentationBySlug = new Map(
    presentationCategories.map((category) => [category.id, category]),
  );
  const childrenByParent = new Map();
  for (const category of categories) {
    if (!category.parentId) continue;
    const children = childrenByParent.get(category.parentId) || [];
    children.push(category);
    childrenByParent.set(category.parentId, children);
  }

  return categories
    .filter((category) => !category.parentId)
    .sort((left, right) => left.displayOrder - right.displayOrder || left.name.localeCompare(right.name))
    .map((category) => {
      const presentation = presentationBySlug.get(category.slug);
      const children = (childrenByParent.get(category.id) || [])
        .sort((left, right) => left.displayOrder - right.displayOrder || left.name.localeCompare(right.name))
        .map((child) => ({ ...child }));
      return {
        id: category.slug,
        backendId: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description || "",
        image: category.imageUrl || presentation?.image || "",
        subcategories: children.map((child) => child.name),
        childCategories: children,
      };
    });
}
