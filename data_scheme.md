
# TTK Database Schema

All table have a fixed ID col, represent the unique id for database
All unique id uses hash algorithm (this one use xxhash) to generate
Some table have a fixed SNID col, represent a unique short name for administrator to use instead of the complex hexed unique id

## Attribute

  - ID:
    - SNID: short name
    - NAME: full name
    - DESC: full description
    - KIND: bitwise flag
    - MIN: Minimum value
    - MAX: Maximum value

  Bitwise flag:
    - 1: main
    - 2: secondary
    - 6: combat
    - 7: utility
    - 8: misc
    - 15: hidden

## Rarity

  - ID:
    - SNID: short name
    - NAME: full name
    - DESC: full description
    - STYLE: css class name to display
    - RARITY_ORDER: numeric value for display priority

## Items

  - ID:
    - SNID: short name
    - NAME: full name
    - DESC: item full description
    - INFO: item short description
    - KIND: bitwise flag
    - META: json metadata of that item

  Bitwise flag (number is the bit position, not the actual value):
    - 1: normal
    - 3: currency
    - 4: undiscardable
    - 5: consumeable
    - 6: unconsumable
    - 10: book
    - 11: material
    - 12: recipe
    - 13: potion
    - 14: pill
    - 16: equipment
    - 25: special


## Player

  - ID:
    - NAME: player display name
    - USERNAME: username used to login
    - PASSWORD: bcrypt password
    - CREATED_AT: timestamp
    - IS_VIP: 1/0

## Inventory

  - ID:
    - ITEM ID: foreign to specific table
    - PLAYER ID: foreign to specific table
    - AMOUNT: numeric value
    - CREATED_AT: timestamp
    - LAST_UPDATED: timestamp

## Player_Attribute

  - ID
    - PLAYER ID
    - META
    - CREATED_AT
    - LAST_UPDATED

## Skill

  - ID:
    - SNID: short name
    - NAME: full name
    - DESC: info
    - KIND: bitwise flag
    - CREATED_AT: timestamp
    - LAST_UPDATED: timestamp
    - META: json metadata

Meta Definition:
  - {
    - `realm`: `realm_snid` (for qi technique)
    - `realm_inner`: numeric value of inner stage from realm (for qi technique)
    - `attribute`: {
      - **refer to attribute definition at [realms](#Realms)**
    - }
  - }

Bitwise flag:
  - 1: qi technique
  - 2: talent
  - 3: equipment
  - 4: buff

## Recipe

  - ID
    - SNID
    - NAME
    - DESC
    - META
    - CREATED_AT
    - LAST_UPDATED

Meta Definition:
  - {
    - `result`: `item_snid`
    - `material`: [
      - {
          - `snid`: `item_snid`
          - `id`: `item_id`
          - `amt`: **amount needed to craft**
      - }
    - ]
    - `chance`: **integer from 0 to 1000000 (translate to 0% to 100%)**
  - }


## Shop

  - ID
    - SNID
    - NAME
    - META
    - CREATED_AT
    - LAST_UPDATED

Meta definition:
  - [
    - {
        - `snid`: `item_snid`
        - `id`: `item_id`
        - `max`: **number**
        - `current`: **number** (do not touch)
        - `recharge_time`: **number** (in seconds)
        - `recharge_amount`: **number** (-1 for max each recharge)
        - `price`: **number** (refer to this new price, optional)
        - `price_mul`: **number** (100 = 100%, multiply the original price, optional)
    - }
  - ]

## Events

  - ID
    - SNID
    - NAME
    - DESC
    - META
    - CREATED_AT
    - LAST_UPDATED
    - START_AT: timestamp
    - END_AT: timestamp

## Chat

  - ID
    - PLAYER ID
    - MESSAGE
    - META
    - IS_SPECIAL
    - CREATED_AT

## PVP

  - ID
    - ATTACKER ID
    - DEFENDER ID
    - RESULT
    - ACTION_LOGS
    - CREATED_AT

## Guild

  - ID
    - SNID
    - NAME
    - INFO
    - OWNER ID
    - LEVEL
    - TIER
    - META
    - CREATED_AT
    - LAST_UPDATED

Meta Definition:
```json
{
  "player_list": [
    {
      "player_id": "id",
      "joined_at": "timestamp",
      "role": "vice/none"
    }
  ],
  "wait_list": [
    {
      "player_id": "id",
      "requested_at": "timestamp"
    }
  ]
}
```

## Explore

  - ID
    - SNID
    - NAME
    - DESC
    - KIND
    - META
    - CREATED_AT
    - LAST_UPDATED

  Bitwise flag:
    - 1: explore
    - 2: dungeon
    - 3: trial
    - 4: ?

## Spirit Root

  - ID
    - SNID
    - NAME
    - DESC
    - META
    - CREATED_AT
    - LAST_UPDATED

## NPCs

  - ID
    - SNID
    - NAME
    - DESC
    - META
    - KIND
    - CREATED_AT
    - LAST_UPDATED

## Realms

  - ID:
    - SNID: short name
    - NAME: full name
    - ATTRIBUTE: json
    - REQ: comma separated string, each represent a number required to break through stage
    - INNER_STAGE: comma separated string, each represent the inner stage of the current realm

Attribute JSON Definition Type:
  - [
    - {
      - `ATTRIBUTE_SNID`: {
        - `type`: `add`/`sub`/`mul`/`div`/`set`
        - `kind`: `base`/`bonus`
        - `valueType`: `flat`/`percent`
        - `value`: **numeric value or string that can be converted into number**
      - }
    - }
  - ]


