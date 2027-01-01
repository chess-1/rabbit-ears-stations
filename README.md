# Rabbit Ears public stations

Home TV stations that people share with [Rabbit Ears](https://github.com/chess-1/rabbit-ears).

## Add your station

1. Set up Public access on your server. The steps are in [Add your server](https://github.com/chess-1/rabbit-ears#add-your-server).
2. **[Fill in the form](https://github.com/chess-1/rabbit-ears-stations/issues/new?template=station.yml)**. You need a free GitHub account.
3. Wait for approval. Each station is checked before it goes on the list.

> **Before you send it:** the form is public right away, even if the station is not approved. Anyone can find your home's IP address from what you list, even if you use a web name. It shows roughly where you live.

People still need an account from you to watch.

## Watch a station

In Rabbit Ears, press **Stations** at the top right of the guide and pick one. Sign in, or request access and wait for its owner to approve you.

Each station is run by its owner, who decides who can watch. No video is kept here.

## Change or remove a station

The form can only add. To change your station or take it off, reply on the form you sent in.

## The list

It is in [`stations.csv`](stations.csv), for the apps to read.

| Column | What it is |
| --- | --- |
| `name` | The station's name |
| `address` | Its public address: a web name or IP, and the port |
| `description` | What is on |
| `logo` | A picture in this project, if there is one |
| `code` | The station's Security code, if given. An app can use it to check that it has reached the right station |
| `adult` | `yes` if the station contains adult content (18+), otherwise `no` |
| `added` | The day it was added |
