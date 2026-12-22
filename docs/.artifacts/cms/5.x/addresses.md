<!-- This file is generated in an automated workflow based on Craft source files. Changes to it will be overwritten the next time the docs are built. -->

<!-- BEGIN PARAMS -->



<!-- textlint-disable -->

| Param                                           | Description
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------
| [addressLine1](#addressline1)                   | Narrows the query results based on the first address line the addresses have.
| [addressLine2](#addressline2)                   | Narrows the query results based on the second address line the addresses have.
| [addressLine3](#addressline3)                   | Narrows the query results based on the third address line the addresses have.
| [administrativeArea](#administrativearea)       | Narrows the query results based on the administrative areas the addresses belongs to.
| [allowOwnerDrafts](#allowownerdrafts)           |
| [allowOwnerRevisions](#allowownerrevisions)     |
| [andNotRelatedTo](#andnotrelatedto)             |
| [andRelatedTo](#andrelatedto)                   |
| [andWith](#andwith)                             |
| [asArray](#asarray)                             |
| [cache](#cache)                                 |
| [canonicalsOnly](#canonicalsonly)               |
| [clearCachedResult](#clearcachedresult)         | Clears the [cached result](https://craftcms.com/docs/5.x/development/element-queries.html#cache).
| [collectIds](#collectids)                       |
| [countryCode](#countrycode)                     | Narrows the query results based on the country the addresses belong to.
| [dateCreated](#datecreated)                     |
| [dateUpdated](#dateupdated)                     |
| [dependentLocality](#dependentlocality)         | Narrows the query results based on the dependent locality the addresses belong to.
| [eagerly](#eagerly)                             |
| [field](#field)                                 |
| [fieldId](#fieldid)                             |
| [firstName](#firstname)                         | Narrows the query results based on the first name the addresses have.
| [fixedOrder](#fixedorder)                       |
| [fullName](#fullname)                           | Narrows the query results based on the full name the addresses have.
| [getFieldLayouts](#getfieldlayouts)             |
| [id](#id)                                       |
| [ignorePlaceholders](#ignoreplaceholders)       |
| [inBulkOp](#inbulkop)                           |
| [inReverse](#inreverse)                         |
| [language](#language)                           |
| [lastName](#lastname)                           | Narrows the query results based on the last name the addresses have.
| [limit](#limit)                                 | Determines the number of addresses that should be returned.
| [locality](#locality)                           | Narrows the query results based on the locality the addresses belong to.
| [notRelatedTo](#notrelatedto)                   |
| [offset](#offset)                               | Determines how many addresses should be skipped in the results.
| [orderBy](#orderby)                             | Determines the order that the addresses should be returned in. (If empty, defaults to `dateCreated DESC, id DESC`.)
| [organization](#organization)                   | Narrows the query results based on the organization the addresses have.
| [organizationTaxId](#organizationtaxid)         | Narrows the query results based on the tax ID the addresses have.
| [owner](#owner)                                 | Sets the [ownerId](#ownerid) and `\craft\elements\db\siteId()` parameters based on a given element.
| [ownerId](#ownerid)                             |
| [postalCode](#postalcode)                       | Narrows the query results based on the postal code the addresses belong to.
| [preferSites](#prefersites)                     |
| [prepForEagerLoading](#prepforeagerloading)     |
| [prepareSubquery](#preparesubquery)             | Prepares the element query and returns its subquery (which determines what elements will be returned).
| [primaryOwner](#primaryowner)                   |
| [primaryOwnerId](#primaryownerid)               |
| [relatedTo](#relatedto)                         |
| [render](#render)                               | Executes the query and renders the resulting elements using their partial templates.
| [search](#search)                               |
| [siteSettingsId](#sitesettingsid)               |
| [sortingCode](#sortingcode)                     | Narrows the query results based on the sorting code the addresses have.
| [trashed](#trashed)                             |
| [uid](#uid)                                     |
| [wasCountEagerLoaded](#wascounteagerloaded)     |
| [wasEagerLoaded](#waseagerloaded)               |
| [with](#with)                                   |
| [withCustomFields](#withcustomfields)           |
| [withProvisionalDrafts](#withprovisionaldrafts) |


<!-- textlint-enable -->


#### `addressLine1`


Narrows the query results based on the first address line the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'23 Craft st'` | with a addressLine1 of `23 Craft st`.
| `'*23*'` | with a addressLine1 containing `23`.
| `'23*'` | with a addressLine1 beginning with `23`.



::: code
```twig
{# Fetch addresses at 23 Craft st #}
{% set addresses = craft.addresses()
  .addressLine1('23 Craft st')
  .all() %}
```

```php
// Fetch addresses at 23 Craft st
$addresses = \craft\elements\Address::find()
    ->addressLine1('23 Craft st')
    ->all();
```
:::


#### `addressLine2`


Narrows the query results based on the second address line the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'Apt 5B'` | with an addressLine2 of `Apt 5B`.
| `'*5B*'` | with an addressLine2 containing `5B`.
| `'5B*'` | with an addressLine2 beginning with `5B`.



::: code
```twig
{# Fetch addresses at Apt 5B #}
{% set addresses = craft.addresses()
  .addressLine2('Apt 5B')
  .all() %}
```

```php
// Fetch addresses at Apt 5B
$addresses = \craft\elements\Address::find()
    ->addressLine2('Apt 5B')
    ->all();
```
:::


#### `addressLine3`


Narrows the query results based on the third address line the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'Suite 212'` | with an addressLine3 of `Suite 212`.
| `'*Suite*'` | with an addressLine3 containing `Suite`.
| `'Suite*'` | with an addressLine3 beginning with `Suite`.



::: code
```twig
{# Fetch addresses at Suite 212 #}
{% set addresses = craft.addresses()
  .addressLine3('Suite 212')
  .all() %}
```

```php
// Fetch addresses at Suite 212
$addresses = \craft\elements\Address::find()
    ->addressLine3('Suite 212')
    ->all();
```
:::


#### `administrativeArea`


Narrows the query results based on the administrative areas the addresses belongs to.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'WA'` | with a administrative area of `WA`.
| `'not WA'` | not in a administrative area of `WA`.
| `['WA', 'SA']` | in a administrative area of `WA` or `SA`.
| `['not', 'WA', 'SA']` | not in a administrative area of `WA` or `SA`.



::: code
```twig
{# Fetch addresses in Western Australia #}
{% set addresses = craft.addresses()
  .administrativeArea('WA')
  .all() %}
```

```php
// Fetch addresses in Western Australia
$addresses = \craft\elements\Address::find()
    ->administrativeArea('WA')
    ->all();
```
:::


#### `allowOwnerDrafts`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-allowownerdrafts" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>








#### `allowOwnerRevisions`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-allowownerrevisions" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>








#### `andNotRelatedTo`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-andnotrelatedto" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `andRelatedTo`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-andrelatedto" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `andWith`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-andwith" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `asArray`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-asarray" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `cache`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-cache" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `canonicalsOnly`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-canonicalsonly" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `clearCachedResult`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-clearcachedresult" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>

Clears the [cached result](https://craftcms.com/docs/5.x/development/element-queries.html#cache).






#### `collectIds`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-collectids" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `countryCode`


Narrows the query results based on the country the addresses belong to.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'AU'` | with a countryCode of `AU`.
| `'not US'` | not in a countryCode of `US`.
| `['AU', 'US']` | in a countryCode of `AU` or `US`.
| `['not', 'AU', 'US']` | not in a countryCode of `AU` or `US`.



::: code
```twig
{# Fetch Australian addresses #}
{% set addresses = craft.addresses()
  .countryCode('AU')
  .all() %}
```

```php
// Fetch Australian addresses
$addresses = \craft\elements\Address::find()
    ->countryCode('AU')
    ->all();
```
:::


#### `dateCreated`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-datecreated" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `dateUpdated`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-dateupdated" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `dependentLocality`


Narrows the query results based on the dependent locality the addresses belong to.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'Darlington'` | with a dependentLocality of `Darlington`.
| `'*Darling*'` | with a dependentLocality containing `Darling`.
| `'Dar*'` | with a dependentLocality beginning with `Dar`.



::: code
```twig
{# Fetch addresses in Darlington #}
{% set addresses = craft.addresses()
  .dependentLocality('Darlington')
  .all() %}
```

```php
// Fetch addresses in Darlington
$addresses = \craft\elements\Address::find()
    ->dependentLocality('Darlington')
    ->all();
```
:::


#### `eagerly`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-eagerly" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `field`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-field" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>








#### `fieldId`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-fieldid" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>








#### `firstName`


Narrows the query results based on the first name the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'John'` | with a firstName of `John`.
| `'*Joh*'` | with a firstName containing `Joh`.
| `'Joh*'` | with a firstName beginning with `Joh`.



::: code
```twig
{# Fetch addresses with first name John #}
{% set addresses = craft.addresses()
  .firstName('John')
  .all() %}
```

```php
// Fetch addresses with first name John
$addresses = \craft\elements\Address::find()
    ->firstName('John')
    ->all();
```
:::


#### `fixedOrder`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-fixedorder" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `fullName`


Narrows the query results based on the full name the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'John Doe'` | with a fullName of `John Doe`.
| `'*Doe*'` | with a fullName containing `Doe`.
| `'John*'` | with a fullName beginning with `John`.



::: code
```twig
{# Fetch addresses for John Doe #}
{% set addresses = craft.addresses()
  .fullName('John Doe')
  .all() %}
```

```php
// Fetch addresses for John Doe
$addresses = \craft\elements\Address::find()
    ->fullName('John Doe')
    ->all();
```
:::


#### `getFieldLayouts`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-getfieldlayouts" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `id`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-id" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `ignorePlaceholders`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-ignoreplaceholders" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `inBulkOp`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-inbulkop" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `inReverse`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-inreverse" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `language`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-language" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `lastName`


Narrows the query results based on the last name the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'Doe'` | with a lastName of `Doe`.
| `'*Do*'` | with a lastName containing `Do`.
| `'Do*'` | with a lastName beginning with `Do`.



::: code
```twig
{# Fetch addresses with last name Doe #}
{% set addresses = craft.addresses()
  .lastName('Doe')
  .all() %}
```

```php
// Fetch addresses with last name Doe
$addresses = \craft\elements\Address::find()
    ->lastName('Doe')
    ->all();
```
:::


#### `limit`

<a class="ref-defined-by" href="https://www.yiiframework.com/doc/api/2.0/yii-db-querytrait#limit()-detail" target="_blank" rel="noopener noreferer">Defined by <code>yii\db\QueryTrait</code></a>

Determines the number of addresses that should be returned.



::: code
```twig
{# Fetch up to 10 addresses  #}
{% set addresses = craft.addresses()
  .limit(10)
  .all() %}
```

```php
// Fetch up to 10 addresses
$addresses = \craft\elements\Address::find()
    ->limit(10)
    ->all();
```
:::


#### `locality`


Narrows the query results based on the locality the addresses belong to.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'Perth'` | with a locality of `Perth`.
| `'*Perth*'` | with a locality containing `Perth`.
| `'Ner*'` | with a locality beginning with `Per`.



::: code
```twig
{# Fetch addresses in Perth #}
{% set addresses = craft.addresses()
  .locality('Perth')
  .all() %}
```

```php
// Fetch addresses in Perth
$addresses = \craft\elements\Address::find()
    ->locality('Perth')
    ->all();
```
:::


#### `notRelatedTo`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-notrelatedto" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `offset`

<a class="ref-defined-by" href="https://www.yiiframework.com/doc/api/2.0/yii-db-querytrait#offset()-detail" target="_blank" rel="noopener noreferer">Defined by <code>yii\db\QueryTrait</code></a>

Determines how many addresses should be skipped in the results.



::: code
```twig
{# Fetch all addresses except for the first 3 #}
{% set addresses = craft.addresses()
  .offset(3)
  .all() %}
```

```php
// Fetch all addresses except for the first 3
$addresses = \craft\elements\Address::find()
    ->offset(3)
    ->all();
```
:::


#### `orderBy`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-orderby" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>

Determines the order that the addresses should be returned in. (If empty, defaults to `dateCreated DESC, id DESC`.)



::: code
```twig
{# Fetch all addresses in order of date created #}
{% set addresses = craft.addresses()
  .orderBy('dateCreated ASC')
  .all() %}
```

```php
// Fetch all addresses in order of date created
$addresses = \craft\elements\Address::find()
    ->orderBy('dateCreated ASC')
    ->all();
```
:::


#### `organization`


Narrows the query results based on the organization the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'Pixel & Tonic'` | with an organization of `Pixel & Tonic`.
| `'*Pixel*'` | with an organization containing `Pixel`.
| `'Pixel*'` | with an organization beginning with `Pixel`.



::: code
```twig
{# Fetch addresses for Pixel & Tonic #}
{% set addresses = craft.addresses()
  .organization('Pixel & Tonic')
  .all() %}
```

```php
// Fetch addresses for Pixel & Tonic
$addresses = \craft\elements\Address::find()
    ->organization('Pixel & Tonic')
    ->all();
```
:::


#### `organizationTaxId`


Narrows the query results based on the tax ID the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'123-456-789'` | with an organizationTaxId of `123-456-789`.
| `'*456*'` | with an organizationTaxId containing `456`.
| `'123*'` | with an organizationTaxId beginning with `123`.



::: code
```twig
{# Fetch addresses with tax ID 123-456-789 #}
{% set addresses = craft.addresses()
  .organizationTaxId('123-456-789')
  .all() %}
```

```php
// Fetch addresses with tax ID 123-456-789
$addresses = \craft\elements\Address::find()
    ->organizationTaxId('123-456-789')
    ->all();
```
:::


#### `owner`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-owner" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>

Sets the [ownerId](#ownerid) and `\craft\elements\db\siteId()` parameters based on a given element.





::: code
```twig
{# Fetch addresses created for this entry #}
{% set addresses = craft.addresses()
  .owner(myEntry)
  .all() %}
```

```php
// Fetch addresses created for this entry
$addresses = \craft\elements\Address::find()
    ->owner($myEntry)
    ->all();
```
:::


#### `ownerId`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-ownerid" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>








#### `postalCode`


Narrows the query results based on the postal code the addresses belong to.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'10001'` | with a postalCode of `10001`.
| `'*001*'` | with a postalCode containing `001`.
| `'100*'` | with a postalCode beginning with `100`.



::: code
```twig
{# Fetch addresses with postal code 10001 #}
{% set addresses = craft.addresses()
  .postalCode('10001')
  .all() %}
```

```php
// Fetch addresses with postal code 10001
$addresses = \craft\elements\Address::find()
    ->postalCode('10001')
    ->all();
```
:::


#### `preferSites`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-prefersites" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `prepForEagerLoading`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-prepforeagerloading" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `prepareSubquery`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-preparesubquery" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>

Prepares the element query and returns its subquery (which determines what elements will be returned).






#### `primaryOwner`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-primaryowner" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>








#### `primaryOwnerId`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-nestedelementquerytrait.html#method-primaryownerid" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\NestedElementQueryTrait</code></a>








#### `relatedTo`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-relatedto" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `render`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-render" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>

Executes the query and renders the resulting elements using their partial templates.

If no partial template exists for an element, its string representation will be output instead.




#### `search`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-search" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `siteSettingsId`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-sitesettingsid" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `sortingCode`


Narrows the query results based on the sorting code the addresses have.

Possible values include:

| Value | Fetches addresses…
| - | -
| `'ABCD'` | with a sortingCode of `ABCD`.
| `'*BC*'` | with a sortingCode containing `BC`.
| `'AB*'` | with a sortingCode beginning with `AB`.



::: code
```twig
{# Fetch addresses with sorting code ABCD #}
{% set addresses = craft.addresses()
  .sortingCode('ABCD')
  .all() %}
```

```php
// Fetch addresses with sorting code ABCD
$addresses = \craft\elements\Address::find()
    ->sortingCode('ABCD')
    ->all();
```
:::


#### `trashed`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-trashed" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `uid`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-uid" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `wasCountEagerLoaded`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-wascounteagerloaded" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `wasEagerLoaded`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-waseagerloaded" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `with`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-with" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `withCustomFields`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-withcustomfields" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `withProvisionalDrafts`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-withprovisionaldrafts" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>









<!-- END PARAMS -->
