<!-- This file is generated in an automated workflow based on Craft source files. Changes to it will be overwritten the next time the docs are built. -->

<!-- BEGIN PARAMS -->



<!-- textlint-disable -->

| Param                                           | Description
| ----------------------------------------------- | -----------------------------------------------------------------------------------------------------------------------------------------------------
| [admin](#admin)                                 | Narrows the query results to only users that have admin accounts.
| [affiliatedSite](#affiliatedsite)               | Narrows the query results based on the users’ affiliated sites.
| [affiliatedSiteId](#affiliatedsiteid)           | Narrows the query results based on the users’ affiliated sites, per the site’s ID(s).
| [andNotRelatedTo](#andnotrelatedto)             |
| [andRelatedTo](#andrelatedto)                   |
| [andWith](#andwith)                             |
| [asArray](#asarray)                             |
| [assetUploaders](#assetuploaders)               | Narrows the query results to only users that have uploaded an asset.
| [authorOf](#authorof)                           | Narrows the query results to users who are the author of the given entry.
| [authors](#authors)                             | Narrows the query results to only users that are authors of an entry.
| [cache](#cache)                                 |
| [can](#can)                                     | Narrows the query results to only users that have a certain user permission, either directly on the user account or through one of their user groups.
| [canonicalsOnly](#canonicalsonly)               |
| [clearCachedResult](#clearcachedresult)         | Clears the [cached result](https://craftcms.com/docs/5.x/development/element-queries.html#cache).
| [collectIds](#collectids)                       |
| [dateCreated](#datecreated)                     |
| [dateUpdated](#dateupdated)                     |
| [eagerly](#eagerly)                             |
| [email](#email)                                 | Narrows the query results based on the users’ email addresses.
| [firstName](#firstname)                         | Narrows the query results based on the users’ first names.
| [fixedOrder](#fixedorder)                       |
| [fullName](#fullname)                           | Narrows the query results based on the users’ full names.
| [getFieldLayouts](#getfieldlayouts)             |
| [group](#group)                                 | Narrows the query results based on the user group the users belong to.
| [groupId](#groupid)                             | Narrows the query results based on the user group the users belong to, per the groups’ IDs.
| [hasPhoto](#hasphoto)                           | Narrows the query results to only users that have (or don’t have) a user photo.
| [id](#id)                                       |
| [ignorePlaceholders](#ignoreplaceholders)       |
| [inBulkOp](#inbulkop)                           |
| [inReverse](#inreverse)                         |
| [language](#language)                           |
| [lastLoginDate](#lastlogindate)                 | Narrows the query results based on the users’ last login dates.
| [lastName](#lastname)                           | Narrows the query results based on the users’ last names.
| [limit](#limit)                                 | Determines the number of users that should be returned.
| [notRelatedTo](#notrelatedto)                   |
| [offset](#offset)                               | Determines how many users should be skipped in the results.
| [orderBy](#orderby)                             | Determines the order that the users should be returned in. (If empty, defaults to ``.)
| [preferSites](#prefersites)                     |
| [prepForEagerLoading](#prepforeagerloading)     |
| [prepareSubquery](#preparesubquery)             | Prepares the element query and returns its subquery (which determines what elements will be returned).
| [relatedTo](#relatedto)                         |
| [render](#render)                               | Executes the query and renders the resulting elements using their partial templates.
| [search](#search)                               |
| [siteSettingsId](#sitesettingsid)               |
| [status](#status)                               | Narrows the query results based on the users’ statuses.
| [trashed](#trashed)                             |
| [uid](#uid)                                     |
| [username](#username)                           | Narrows the query results based on the users’ usernames.
| [wasCountEagerLoaded](#wascounteagerloaded)     |
| [wasEagerLoaded](#waseagerloaded)               |
| [with](#with)                                   |
| [withCustomFields](#withcustomfields)           |
| [withGroups](#withgroups)                       | Causes the query to return matching users eager-loaded with their user groups.
| [withProvisionalDrafts](#withprovisionaldrafts) |


<!-- textlint-enable -->


#### `admin`


Narrows the query results to only users that have admin accounts.



::: code
```twig
{# Fetch admins #}
{% set users = craft.users()
  .admin()
  .all() %}
```

```php
// Fetch admins
$users = \craft\elements\User::find()
    ->admin()
    ->all();
```
:::


#### `affiliatedSite`


Narrows the query results based on the users’ affiliated sites.

Possible values include:

| Value | Fetches users…
| - | -
| `'foo'` | affiliated with the site with a handle of `foo`.
| `['foo', 'bar']` | affiliated with a site with a handle of `foo` or `bar`.
| `['not', 'foo', 'bar']` | not affiliated with a site with a handle of `foo` or `bar`.
| a [craft\models\Site](craft5:craft\models\Site) object | affiliated with the site represented by the object.
| `'*'` | affiliated with any site.



::: code
```twig
{# Fetch users affiliated with the Foo site #}
{% set users = craft.users()
  .affiliatedSite('foo')
  .all() %}
```

```php
// Fetch users affiliated with the Foo site
$users = \craft\elements\User::find()
    ->affiliatedSite('foo')
    ->all();
```
:::


#### `affiliatedSiteId`


Narrows the query results based on the users’ affiliated sites, per the site’s ID(s).

Possible values include:

| Value | Fetches users…
| - | -
| `1` | affiliated with the site with an ID of `1`.
| `[1, 2]` | affiliated with a site with an ID of `1` or `2`.
| `['not', 1, 2]` | not affiliated with a site with an ID of `1` or `2`.
| `'*'` | affiliated with any site.



::: code
```twig
{# Fetch users affiliated with the site with an ID of 1 #}
{% set users = craft.users()
  .affiliatedSiteId(1)
  .all() %}
```

```php
// Fetch users affiliated with the site with an ID of 1
$users = \craft\elements\User::find()
    ->affiliatedSiteId(1)
    ->all();
```
:::


#### `andNotRelatedTo`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-andnotrelatedto" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `andRelatedTo`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-andrelatedto" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `andWith`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-andwith" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `asArray`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-asarray" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `assetUploaders`


Narrows the query results to only users that have uploaded an asset.



::: code
```twig
{# Fetch all users who have uploaded an asset #}
{% set users = craft.users()
  .assetUploaders()
  .all() %}
```

```php
// Fetch all users who have uploaded an asset
$users = \craft\elements\User::find()
    ->assetUploaders()
    ->all();
```
:::


#### `authorOf`


Narrows the query results to users who are the author of the given entry.






#### `authors`


Narrows the query results to only users that are authors of an entry.



::: code
```twig
{# Fetch authors #}
{% set users = craft.users()
  .authors()
  .all() %}
```

```php
// Fetch authors
$users = \craft\elements\User::find()
    ->authors()
    ->all();
```
:::


#### `cache`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-cache" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `can`


Narrows the query results to only users that have a certain user permission, either directly on the user account or through one of their user groups.

See [User Management](https://craftcms.com/docs/5.x/system/user-management.html) for a full list of available user permissions defined by Craft.



::: code
```twig
{# Fetch users who can access the front end when the system is offline #}
{% set users = craft.users()
  .can('accessSiteWhenSystemIsOff')
  .all() %}
```

```php
// Fetch users who can access the front end when the system is offline
$users = \craft\elements\User::find()
    ->can('accessSiteWhenSystemIsOff')
    ->all();
```
:::


#### `canonicalsOnly`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-canonicalsonly" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `clearCachedResult`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-clearcachedresult" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>

Clears the [cached result](https://craftcms.com/docs/5.x/development/element-queries.html#cache).






#### `collectIds`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-collectids" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `dateCreated`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-datecreated" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `dateUpdated`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-dateupdated" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `eagerly`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-eagerly" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `email`


Narrows the query results based on the users’ email addresses.

Possible values include:

| Value | Fetches users…
| - | -
| `'me@domain.tld'` | with an email of `me@domain.tld`.
| `'not me@domain.tld'` | not with an email of `me@domain.tld`.
| `'*@domain.tld'` | with an email that ends with `@domain.tld`.



::: code
```twig
{# Fetch users with a .co.uk domain on their email address #}
{% set users = craft.users()
  .email('*.co.uk')
  .all() %}
```

```php
// Fetch users with a .co.uk domain on their email address
$users = \craft\elements\User::find()
    ->email('*.co.uk')
    ->all();
```
:::


#### `firstName`


Narrows the query results based on the users’ first names.

Possible values include:

| Value | Fetches users…
| - | -
| `'Jane'` | with a first name of `Jane`.
| `'not Jane'` | not with a first name of `Jane`.



::: code
```twig
{# Fetch all the Jane's #}
{% set users = craft.users()
  .firstName('Jane')
  .all() %}
```

```php
// Fetch all the Jane's
$users = \craft\elements\User::find()
    ->firstName('Jane')
    ->one();
```
:::


#### `fixedOrder`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-fixedorder" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `fullName`


Narrows the query results based on the users’ full names.

Possible values include:

| Value | Fetches users…
| - | -
| `'Jane Doe'` | with a full name of `Jane Doe`.
| `'not Jane Doe'` | not with a full name of `Jane Doe`.



::: code
```twig
{# Fetch all the Jane Doe's #}
{% set users = craft.users()
  .fullName('Jane Doe')
  .all() %}
```

```php
// Fetch all the Jane Doe's
$users = \craft\elements\User::find()
    ->fullName('JaneDoe')
    ->one();
```
:::


#### `getFieldLayouts`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-getfieldlayouts" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `group`


Narrows the query results based on the user group the users belong to.

Possible values include:

| Value | Fetches users…
| - | -
| `'foo'` | in a group with a handle of `foo`.
| `'not foo'` | not in a group with a handle of `foo`.
| `['foo', 'bar']` | in a group with a handle of `foo` or `bar`.
| `['and', 'foo', 'bar']` | in both groups with handles of `foo` or `bar`.
| `['not', 'foo', 'bar']` | not in a group with a handle of `foo` or `bar`.
| a [UserGroup](craft5:craft\models\UserGroup) object | in a group represented by the object.



::: code
```twig
{# Fetch users in the Foo user group #}
{% set users = craft.users()
  .group('foo')
  .all() %}
```

```php
// Fetch users in the Foo user group
$users = \craft\elements\User::find()
    ->group('foo')
    ->all();
```
:::


#### `groupId`


Narrows the query results based on the user group the users belong to, per the groups’ IDs.

Possible values include:

| Value | Fetches users…
| - | -
| `1` | in a group with an ID of 1.
| `'not 1'` | not in a group with an ID of 1.
| `[1, 2]` | in a group with an ID of 1 or 2.
| `['and', 1, 2]` | in both groups with IDs of 1 or 2.
| `['not', 1, 2]` | not in a group with an ID of 1 or 2.



::: code
```twig
{# Fetch users in a group with an ID of 1 #}
{% set users = craft.users()
  .groupId(1)
  .all() %}
```

```php
// Fetch users in a group with an ID of 1
$users = \craft\elements\User::find()
    ->groupId(1)
    ->all();
```
:::


#### `hasPhoto`


Narrows the query results to only users that have (or don’t have) a user photo.



::: code
```twig
{# Fetch users with photos #}
{% set users = craft.users()
  .hasPhoto()
  .all() %}
```

```php
// Fetch users without photos
$users = \craft\elements\User::find()
    ->hasPhoto()
    ->all();
```
:::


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








#### `lastLoginDate`


Narrows the query results based on the users’ last login dates.

Possible values include:

| Value | Fetches users…
| - | -
| `'>= 2018-04-01'` | that last logged in on or after 2018-04-01.
| `'< 2018-05-01'` | that last logged in before 2018-05-01.
| `['and', '>= 2018-04-04', '< 2018-05-01']` | that last logged in between 2018-04-01 and 2018-05-01.
| `now`/`today`/`tomorrow`/`yesterday` | that last logged in at midnight of the specified relative date.



::: code
```twig
{# Fetch users that logged in recently #}
{% set aWeekAgo = date('7 days ago')|atom %}

{% set users = craft.users()
  .lastLoginDate(">= #{aWeekAgo}")
  .all() %}
```

```php
// Fetch users that logged in recently
$aWeekAgo = (new \DateTime('7 days ago'))->format(\DateTime::ATOM);

$users = \craft\elements\User::find()
    ->lastLoginDate(">= {$aWeekAgo}")
    ->all();
```
:::


#### `lastName`


Narrows the query results based on the users’ last names.

Possible values include:

| Value | Fetches users…
| - | -
| `'Doe'` | with a last name of `Doe`.
| `'not Doe'` | not with a last name of `Doe`.



::: code
```twig
{# Fetch all the Doe's #}
{% set users = craft.users()
  .lastName('Doe')
  .all() %}
```

```php
// Fetch all the Doe's
$users = \craft\elements\User::find()
    ->lastName('Doe')
    ->one();
```
:::


#### `limit`

<a class="ref-defined-by" href="https://www.yiiframework.com/doc/api/2.0/yii-db-querytrait#limit()-detail" target="_blank" rel="noopener noreferer">Defined by <code>yii\db\QueryTrait</code></a>

Determines the number of users that should be returned.



::: code
```twig
{# Fetch up to 10 users  #}
{% set users = craft.users()
  .limit(10)
  .all() %}
```

```php
// Fetch up to 10 users
$users = \craft\elements\User::find()
    ->limit(10)
    ->all();
```
:::


#### `notRelatedTo`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-notrelatedto" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `offset`

<a class="ref-defined-by" href="https://www.yiiframework.com/doc/api/2.0/yii-db-querytrait#offset()-detail" target="_blank" rel="noopener noreferer">Defined by <code>yii\db\QueryTrait</code></a>

Determines how many users should be skipped in the results.



::: code
```twig
{# Fetch all users except for the first 3 #}
{% set users = craft.users()
  .offset(3)
  .all() %}
```

```php
// Fetch all users except for the first 3
$users = \craft\elements\User::find()
    ->offset(3)
    ->all();
```
:::


#### `orderBy`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-orderby" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>

Determines the order that the users should be returned in. (If empty, defaults to ``.)



::: code
```twig
{# Fetch all users in order of date created #}
{% set users = craft.users()
  .orderBy('dateCreated ASC')
  .all() %}
```

```php
// Fetch all users in order of date created
$users = \craft\elements\User::find()
    ->orderBy('dateCreated ASC')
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








#### `status`


Narrows the query results based on the users’ statuses.

Possible values include:

| Value | Fetches users…
| - | -
| `'inactive'` | with inactive accounts.
| `'active'` | with active accounts.
| `'pending'` | with accounts that are still pending activation.
| `'credentialed'` | with either active or pending accounts.
| `'suspended'` | with suspended accounts.
| `'locked'` | with locked accounts (regardless of whether they’re active or suspended).
| `['active', 'suspended']` | with active or suspended accounts.
| `['not', 'active', 'suspended']` | without active or suspended accounts.



::: code
```twig
{# Fetch active and locked users #}
{% set users = craft.users()
  .status(['active', 'locked'])
  .all() %}
```

```php
// Fetch active and locked users
$users = \craft\elements\User::find()
    ->status(['active', 'locked'])
    ->all();
```
:::


#### `trashed`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-trashed" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `uid`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-uid" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `username`


Narrows the query results based on the users’ usernames.

Possible values include:

| Value | Fetches users…
| - | -
| `'foo'` | with a username of `foo`.
| `'not foo'` | not with a username of `foo`.



::: code
```twig
{# Get the requested username #}
{% set requestedUsername = craft.app.request.getSegment(2) %}

{# Fetch that user #}
{% set user = craft.users()
  .username(requestedUsername|literal)
  .one() %}
```

```php
// Get the requested username
$requestedUsername = \Craft::$app->request->getSegment(2);

// Fetch that user
$user = \craft\elements\User::find()
    ->username(\craft\helpers\Db::escapeParam($requestedUsername))
    ->one();
```
:::


#### `wasCountEagerLoaded`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-wascounteagerloaded" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `wasEagerLoaded`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-waseagerloaded" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `with`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-with" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `withCustomFields`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-withcustomfields" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>








#### `withGroups`


Causes the query to return matching users eager-loaded with their user groups.

Possible values include:

| Value | Fetches users…
| - | -
| `'>= 2018-04-01'` | that last logged-in on or after 2018-04-01.
| `'< 2018-05-01'` | that last logged-in before 2018-05-01
| `['and', '>= 2018-04-04', '< 2018-05-01']` | that last logged-in between 2018-04-01 and 2018-05-01.



::: code
```twig
{# fetch users with their user groups #}
{% set users = craft.users()
  .withGroups()
  .all() %}
```

```php
// fetch users with their user groups
$users = \craft\elements\User::find()
    ->withGroups()
    ->all();
```
:::


#### `withProvisionalDrafts`

<a class="ref-defined-by" href="https://docs.craftcms.com/api/v5/craft-elements-db-elementquery.html#method-withprovisionaldrafts" target="_blank" rel="noopener noreferer">Defined by <code>craft\elements\db\ElementQuery</code></a>









<!-- END PARAMS -->
