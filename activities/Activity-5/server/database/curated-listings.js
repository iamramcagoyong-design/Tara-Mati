const curatedListings = require("../../public/curated-listings.json");

const migrationName = "replace-approved-listings-with-curated-catalog-v1";
const coordinatesMigrationName = "apply-supplied-listing-coordinates-v1";
const additionalListingsMigrationName = "add-souvenir-market-listings-v1";
const listingDescriptionsMigrationName = "refresh-souvenir-market-listing-descriptions-v1";
const listingContactsMigrationName = "apply-supplied-listing-contacts-v1";

function applyCuratedListings(db) {
  const migrate = db.transaction(() => {
    const alreadyApplied = db.prepare(
      "SELECT 1 FROM app_migrations WHERE name = ?"
    ).get(migrationName);
    let catalogApplied = false;

    if (!alreadyApplied) {
      db.prepare("DELETE FROM listings WHERE status = 'approved'").run();

      const insertListing = db.prepare(`
        INSERT INTO listings (
          name, category, category_label, location, price, price_label, description, image,
          phone, email, rating, latitude, longitude, status, user_id
        )
        VALUES (
          @name, @category, @category_label, @location, @price, @price_label, @description, @image,
          @phone, @email, @rating, @latitude, @longitude, 'approved', NULL
        )
      `);

      curatedListings.forEach(listing => insertListing.run({
        ...listing,
        category_label: listing.category_label ?? null,
        latitude: listing.latitude ?? null,
        longitude: listing.longitude ?? null
      }));

      db.prepare("INSERT INTO app_migrations (name) VALUES (?)").run(migrationName);
      catalogApplied = true;
    }

    const coordinatesAlreadyApplied = db.prepare(
      "SELECT 1 FROM app_migrations WHERE name = ?"
    ).get(coordinatesMigrationName);
    let coordinatesApplied = false;

    if (!coordinatesAlreadyApplied) {
      const updateCoordinates = db.prepare(`
        UPDATE listings
        SET latitude = ?, longitude = ?, updated_at = CURRENT_TIMESTAMP
        WHERE name = ? AND image = ? AND user_id IS NULL AND status = 'approved'
      `);

      curatedListings.forEach(listing => {
        if (listing.latitude === undefined || listing.longitude === undefined) return;
        updateCoordinates.run(listing.latitude, listing.longitude, listing.name, listing.image);
      });

      db.prepare("INSERT INTO app_migrations (name) VALUES (?)").run(coordinatesMigrationName);
      coordinatesApplied = true;
    }

    const additionalListingsAlreadyApplied = db.prepare(
      "SELECT 1 FROM app_migrations WHERE name = ?"
    ).get(additionalListingsMigrationName);
    let additionalListingsApplied = false;

    if (!additionalListingsAlreadyApplied) {
      const insertAdditionalListing = db.prepare(`
        INSERT INTO listings (
          name, category, category_label, location, price, price_label, description, image,
          phone, email, rating, latitude, longitude, status, user_id
        )
        VALUES (
          @name, @category, @category_label, @location, @price, @price_label, @description, @image,
          @phone, @email, @rating, @latitude, @longitude, 'approved', NULL
        )
      `);
      const findExistingListing = db.prepare(`
        SELECT 1 FROM listings
        WHERE name = ? AND image = ? AND user_id IS NULL AND status = 'approved'
      `);
      curatedListings.filter(listing => listing.category_label).forEach(listing => {
        const exists = findExistingListing.get(listing.name, listing.image);
        if (!exists) {
          insertAdditionalListing.run({
            ...listing,
            category_label: listing.category_label ?? null,
            latitude: listing.latitude ?? null,
            longitude: listing.longitude ?? null
          });
        }
      });

      db.prepare("INSERT INTO app_migrations (name) VALUES (?)").run(additionalListingsMigrationName);
      additionalListingsApplied = true;
    }

    const listingDescriptionsAlreadyApplied = db.prepare(
      "SELECT 1 FROM app_migrations WHERE name = ?"
    ).get(listingDescriptionsMigrationName);
    let listingDescriptionsApplied = false;

    if (!listingDescriptionsAlreadyApplied) {
      const updateDescription = db.prepare(`
        UPDATE listings
        SET description = ?, updated_at = CURRENT_TIMESTAMP
        WHERE name = ? AND image = ? AND user_id IS NULL AND status = 'approved'
      `);
      curatedListings.filter(listing => listing.category_label).forEach(listing => {
        updateDescription.run(listing.description, listing.name, listing.image);
      });

      db.prepare("INSERT INTO app_migrations (name) VALUES (?)").run(listingDescriptionsMigrationName);
      listingDescriptionsApplied = true;
    }

    const listingContactsAlreadyApplied = db.prepare(
      "SELECT 1 FROM app_migrations WHERE name = ?"
    ).get(listingContactsMigrationName);
    let listingContactsApplied = false;

    if (!listingContactsAlreadyApplied) {
      const updateContacts = db.prepare(`
        UPDATE listings
        SET phone = ?, email = ?, updated_at = CURRENT_TIMESTAMP
        WHERE name = ? AND image = ? AND user_id IS NULL AND status = 'approved'
      `);
      curatedListings.forEach(listing => {
        updateContacts.run(
          listing.phone ?? null,
          listing.email ?? null,
          listing.name,
          listing.image
        );
      });

      db.prepare("INSERT INTO app_migrations (name) VALUES (?)").run(listingContactsMigrationName);
      listingContactsApplied = true;
    }

    return {
      catalogApplied,
      coordinatesApplied,
      additionalListingsApplied,
      listingDescriptionsApplied,
      listingContactsApplied
    };
  });

  return migrate();
}

if (require.main === module) {
  const { initializeDatabase } = require("./init");
  const db = initializeDatabase();
  const result = applyCuratedListings(db);
  db.close();
  if (result.catalogApplied) {
    console.log(`Imported ${curatedListings.length} curated listings.`);
  } else if (result.additionalListingsApplied) {
    console.log("Added souvenir shop and local products listings.");
  } else if (result.listingDescriptionsApplied) {
    console.log("Updated souvenir shop and local products descriptions.");
  } else if (result.listingContactsApplied) {
    console.log("Applied supplied listing contact details.");
  } else if (result.coordinatesApplied) {
    console.log(`Applied supplied coordinates to ${curatedListings.length} curated listings.`);
  } else {
    console.log("Curated listing migrations were already applied.");
  }
}

module.exports = { applyCuratedListings };
