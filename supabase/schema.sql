create table sellers(id uuid primary key references auth.users on delete cascade,
 nama text not null check(length(nama)<=80), kelas text not null check(length(kelas)<=30),
 wa text not null unique check(wa ~ '^628[0-9]{8,11}$'), toko text not null check(length(toko)<=80),
 deskripsi text not null default '' check(length(deskripsi)<=500),
 foto text not null default '' check(foto='' or (length(foto)<100000 and foto ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$')),
 approved boolean not null default false);
-- shortcut: foto disimpan di database; pindah ke Supabase Storage kalau produk sudah ratusan
create table products(id uuid primary key default gen_random_uuid(),
 "sellerId" uuid not null default auth.uid() references sellers on delete cascade,
 nama text not null check(length(nama)<=120), kategori text not null check(kategori in('Makanan','Minuman','Camilan','Kue')),
 deskripsi text not null check(length(deskripsi)<=1000),
 fotos jsonb not null check(length(fotos::text)<600000 and fotos::text ~ '^\["data:image/jpeg;base64,[A-Za-z0-9+/=]+"(, "data:image/jpeg;base64,[A-Za-z0-9+/=]+"){0,2}\]$'),
 harga int not null check(harga between 1 and 10000000), status text not null check(status in('ready','po')),
 stok int not null default 0 check(stok between 0 and 10000), "estimasiPO" date, dibuat timestamptz default now());
create table orders(id uuid primary key default gen_random_uuid(),
 "productId" uuid references products on delete set null, "sellerId" uuid not null references sellers on delete cascade,
 "namaPembeli" text not null check(length("namaPembeli") between 1 and 80), "kelasPembeli" text not null check(length("kelasPembeli") between 1 and 30),
 jumlah int not null check(jumlah between 1 and 100), total bigint not null, catatan text check(length(catatan)<=300),
 state text not null default 'baru', tanggal timestamptz default now());
create table reviews("orderId" uuid primary key references orders on delete cascade, "sellerId" uuid not null references sellers on delete cascade,
 rating int not null check(rating between 1 and 5), komentar text check(length(komentar)<=200), "namaPembeli" text, tanggal timestamptz default now());

alter table sellers enable row level security;  alter table products enable row level security;
alter table orders enable row level security;   alter table reviews enable row level security;
revoke all on sellers,products,orders,reviews from anon,authenticated;
grant select on sellers,products to anon,authenticated;
grant insert(id,nama,kelas,wa,toko,deskripsi,foto), update(nama,kelas,wa,toko,deskripsi,foto) on sellers to authenticated;
grant insert, update, delete on products to authenticated;
grant select on orders to authenticated;
-- orderId sengaja tidak bisa dibaca publik: itu "kunci" riwayat pembeli
grant select("sellerId",rating,komentar,"namaPembeli",tanggal) on reviews to anon,authenticated;
create policy a on sellers for select using(approved or id=auth.uid());
create policy b on sellers for insert with check(id=auth.uid());
create policy c on sellers for update using(id=auth.uid());
create policy d on products for select using("sellerId"=auth.uid() or exists(select 1 from sellers s where s.id="sellerId" and s.approved));
create policy e on products for all to authenticated using("sellerId"=auth.uid()) with check("sellerId"=auth.uid());
create policy f on orders for select using("sellerId"=auth.uid());
create policy g on reviews for select using(true);

create function buat_pesanan(pid uuid, n text, k text, j int, c text) returns uuid language plpgsql security definer set search_path=public as $$
declare p products; oid uuid;
begin
 select pr.* into p from products pr join sellers s on s.id=pr."sellerId" and s.approved where pr.id=pid for update of pr;
 if p.id is null then raise exception 'Produk tidak tersedia'; end if;
 if j is null or j<1 or j>100 then raise exception 'Jumlah harus 1-100'; end if;
 -- shortcut: rem spam kasar; pasang CAPTCHA kalau sudah disalahgunakan
 if (select count(*) from orders where "sellerId"=p."sellerId" and tanggal>now()-interval '1 minute')>=10 then raise exception 'Terlalu ramai, coba lagi sebentar'; end if;
 if p.status='ready' then
  if j>p.stok then raise exception 'Jumlah melebihi stok (%)', p.stok; end if;
  update products set stok=stok-j where id=pid;
 end if;
 insert into orders("productId","sellerId","namaPembeli","kelasPembeli",jumlah,total,catatan)
 values(pid,p."sellerId",trim(n),trim(k),j,j::bigint*p.harga,trim(c)) returning id into oid;
 return oid;
end $$;
create function pesanan_saya(ids uuid[]) returns setof orders language sql security definer set search_path=public as
 $$ select * from orders where id=any(ids[1:200]) $$;
create function ubah_status(oid uuid, baru text) returns void language plpgsql security definer set search_path=public as $$
declare o orders;
begin
 select * into o from orders where id=oid and "sellerId"=auth.uid() for update;
 if o.id is null or baru is null or not ((o.state='baru' and baru in('diproses','selesai','batal')) or (o.state='diproses' and baru in('selesai','batal')))
  then raise exception 'Status tidak bisa diubah'; end if;
 update orders set state=baru where id=oid;
 if baru='batal' then update products set stok=stok+o.jumlah where id=o."productId" and status='ready'; end if;
end $$;
create function beri_nilai(oid uuid, r int, komen text) returns void language plpgsql security definer set search_path=public as $$
declare o orders;
begin
 update orders set state='dinilai' where id=oid and state='selesai' returning * into o;
 if o.id is null then raise exception 'Pesanan belum selesai atau sudah dinilai'; end if;
 insert into reviews("orderId","sellerId",rating,komentar,"namaPembeli") values(oid,o."sellerId",r,trim(komen),o."namaPembeli");
end $$;
